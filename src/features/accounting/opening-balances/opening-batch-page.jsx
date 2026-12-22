import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Link,
  useNavigate,
  useParams,
  useOutletContext,
} from 'react-router-dom';
import { Save, WalletCards } from 'lucide-react';
import Breadcrumb from '../../../shared/ui/breadcrumb';
import FormInput from '../../../shared/ui/input';
import SearchableSelect from '../../../shared/ui/searchable-select';
import { getErrorMessage, toast } from '../../../shared/lib/toast';
import { useFinancialPeriods } from '../../transactions/invoices/shared/hooks/invoices.queries';
import {
  periodId,
  periodLabel,
} from '../financial-closings/financial-closings.utils';
import {
  batchId,
  batchStatus,
  canApproveBatch,
  getOpeningBalanceAccess,
  createBatchPayload,
  lineKey,
  lineSection,
  sectionLabels,
} from './opening-balances.utils';
import {
  createOpeningBatch,
  getOpeningBatch,
  runBatchAction,
} from './opening-balances.api';
import {
  BatchActions,
  BatchSummary,
  ErrorPanel,
  QueryState,
  StatusBadge,
} from './opening-balance-ui';
import BalanceGrid from './balance-grid';
import PartyTree from './party-balance-tree';
import LookupBalances from './lookup-balances';
import SavedPartyLines from './saved-party-lines';
import OpeningCheques from './opening-cheques';
import { BatchAgingImport, CustomerImport } from './opening-imports';

const OpeningBatchEditor = ({ batch: initialBatch, id }) => {
  const access = getOpeningBalanceAccess(useOutletContext());
  const navigate = useNavigate();
  const client = useQueryClient();
  const periods = useFinancialPeriods();
  const [tab, setTab] = useState('general');
  const [form, setForm] = useState(() => ({
    financialPeriodID:
      initialBatch?.financialPeriodID ?? initialBatch?.financialPeriodId ?? '',
    openingDate: String(initialBatch?.openingDate ?? '').split('T')[0],
  }));
  const [drafts, setDrafts] = useState({});
  const [validation, setValidation] = useState(null);
  const [localError, setLocalError] = useState('');
  const [created, setCreated] = useState(null);
  const [importBusy, setImportBusy] = useState(false);
  const [importedPeriods, setImportedPeriods] = useState({});
  const batch = initialBatch ?? created;
  const create = useMutation({
    mutationFn: (payload) => {
      if (!access.canCreate)
        throw new Error('ليس لديك صلاحية إنشاء أرصدة افتتاحية');
      return createOpeningBatch(payload);
    },
    retry: false,
    onSuccess: async (data) => {
      setCreated(data?.batch ?? data);
      setDrafts({});
      await client.invalidateQueries({ queryKey: ['opening-balances'] });
      toast.success('تم حفظ المسودة');
      const newId =
        batchId(data?.batch ?? data) ??
        (Number.isSafeInteger(Number(data)) && Number(data) > 0
          ? Number(data)
          : null);
      if (newId != null)
        navigate(`/opening-balance-batches/${newId}`, { replace: true });
    },
  });
  const action = useMutation({
    mutationFn: async (operation) => {
      if (operation === 'validate' ? !access.canEdit : !access.canPost)
        throw new Error('ليس لديك صلاحية لتنفيذ هذه العملية');
      const latest = await getOpeningBatch(id);
      if (batchStatus(latest) === 'Posted')
        throw new Error('الدفعة مرحّلة ولا يمكن تعديلها');
      if (
        operation === 'approve' &&
        !canApproveBatch(latest, false, validation)
      )
        throw new Error(
          'يجب مراجعة الدفعة وإزالة فرق الرصيد والأخطاء قبل الاعتماد'
        );
      return runBatchAction(id, operation);
    },
    retry: false,
    onMutate: () => {
      setLocalError('');
    },
    onSuccess: (data) => {
      setValidation(data);
      if (data?.isValid !== false && data?.success !== false)
        toast.success('تم تنفيذ العملية');
    },
    onSettled: () =>
      client.invalidateQueries({ queryKey: ['opening-balances'] }),
  });
  const busy = create.isPending || action.isPending || importBusy;
  // No update endpoint is published for batches. Never simulate an update by
  // creating a duplicate batch or writing directly to its journal entry.
  const readonly = Boolean(id) || create.isSuccess;
  const savedLines = batch?.lines ?? [];
  const changeLine = (line) => {
    if (readonly || busy || !access.canCreate) return;
    setDrafts((previous) => ({ ...previous, [lineKey(line)]: line }));
    setValidation(null);
    setLocalError('');
  };
  const save = () => {
    if (readonly || busy || !access.canCreate) return;
    try {
      const period = periods.data?.find(
        (item) => String(periodId(item)) === String(form.financialPeriodID)
      );
      if (!period || period.isClosed === true)
        throw new Error('اختر فترة مالية مفتوحة');
      if (
        (period.startDate &&
          form.openingDate < period.startDate.slice(0, 10)) ||
        (period.endDate && form.openingDate > period.endDate.slice(0, 10))
      )
        throw new Error('تاريخ الافتتاح خارج الفترة المالية المختارة');
      setLocalError('');
      create.mutate(createBatchPayload(form, Object.values(drafts)));
    } catch (error) {
      setLocalError(error.message);
    }
  };
  return (
    <div className="space-y-6 p-6" dir="rtl">
      <Breadcrumb
        items={[
          { label: 'المحاسبة' },
          { label: 'دفعات الأرصدة الافتتاحية', to: '/opening-balance-batches' },
          { label: id ? 'تفاصيل الدفعة' : 'دفعة جديدة' },
        ]}
      />
      <header className="space-y-5 rounded-xl border border-gray-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary/5 p-3 text-primary">
              <WalletCards size={26} />
            </div>
            <div>
              <h1 className="text-2xl font-bold">
                {id
                  ? `الدفعة ${batch?.batchNumber ?? id}`
                  : 'إنشاء دفعة أرصدة افتتاحية'}
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                الأرصدة على الحسابات الموجودة دون إنشاء حسابات جديدة
              </p>
            </div>
          </div>
          <StatusBadge batch={batch ?? { status: 'Draft' }} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <SearchableSelect
            label="الفترة المالية"
            disabled={readonly || busy || !access.canCreate}
            value={form.financialPeriodID}
            options={(periods.data ?? []).map((period) => ({
              value: String(periodId(period)),
              label: periodLabel(period),
            }))}
            onChange={(event) =>
              setForm((previous) => ({
                ...previous,
                financialPeriodID: event.target.value,
              }))
            }
          />
          <FormInput
            id="opening-date"
            label="تاريخ الافتتاح"
            type="date"
            value={form.openingDate}
            disabled={readonly || busy || !access.canCreate}
            onChange={(event) =>
              setForm((previous) => ({
                ...previous,
                openingDate: event.target.value,
              }))
            }
          />
          <FormInput
            id="batch-number"
            label="رقم الدفعة"
            value={batch?.batchNumber ?? batchId(batch) ?? 'يُحدد عند الحفظ'}
            disabled
          />
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={
              readonly ||
              busy ||
              !access.canCreate ||
              periods.isPending ||
              periods.isError
            }
            onClick={save}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm text-white disabled:opacity-40"
          >
            <Save size={16} />
            {create.isPending ? 'جاري الحفظ...' : 'حفظ مسودة'}
          </button>
          <BatchActions
            batch={batch ?? { status: 'Draft' }}
            dirty={!readonly}
            busy={busy}
            validation={validation}
            onAction={(operation) => action.mutate(operation)}
          />
          <Link
            to="/opening-balance-batches"
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm"
          >
            سجل الدفعات
          </Link>
        </div>
        <p className="text-xs text-amber-800">
          {batchStatus(batch) === 'Posted'
            ? 'هذه الدفعة مرحّلة ومقفلة للتعديل والحذف.'
            : readonly
              ? 'الدفعة محفوظة للعرض والمراجعة. تعديل المسودات المحفوظة وترحيل الدفعات غير متاحين حاليًا.'
              : 'احفظ المسودة أولًا لإظهار الإجماليات وإتاحة المراجعة والاعتماد. ترحيل الدفعات غير متاح حاليًا.'}
        </p>
      </header>
      <BatchSummary batch={batch} dirty={!readonly} />
      {periods.isError && (
        <p role="alert" className="text-red-700">
          تعذر تحميل الفترات المالية.{' '}
          <button
            type="button"
            className="underline"
            onClick={() => periods.refetch()}
          >
            إعادة المحاولة
          </button>
        </p>
      )}
      <ErrorPanel value={batch} />
      <ErrorPanel value={validation} />
      <ErrorPanel
        value={create.error?.response?.data ?? action.error?.response?.data}
        message={
          localError ||
          (create.error && getErrorMessage(create.error, 'تعذر حفظ المسودة')) ||
          (action.error && getErrorMessage(action.error, 'تعذر تنفيذ العملية'))
        }
      />
      {create.isSuccess && !id && (
        <p className="rounded-xl bg-emerald-50 p-4 text-emerald-800">
          تم حفظ المسودة. يمكنك فتحها من سجل الدفعات. لا تعِد إنشاء نفس الأرصدة.
        </p>
      )}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div
          role="tablist"
          aria-label="أقسام الأرصدة الافتتاحية"
          className="flex overflow-x-auto border-b border-gray-200 bg-gray-50/50"
        >
          {Object.entries(sectionLabels).map(([key, label]) => (
            <button
              key={key}
              id={`tab-${key}`}
              role="tab"
              aria-selected={tab === key}
              aria-controls="opening-tab-panel"
              type="button"
              onClick={() => setTab(key)}
              className={`shrink-0 border-b-2 px-5 py-4 text-sm font-semibold ${tab === key ? 'border-primary bg-white text-primary' : 'border-transparent text-gray-500 hover:text-primary'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div
          id="opening-tab-panel"
          role="tabpanel"
          aria-labelledby={`tab-${tab}`}
          className="space-y-5 p-5"
        >
          {tab === 'cheques' ? (
            <OpeningCheques key={form.openingDate} date={form.openingDate} />
          ) : readonly ? (
            ['customers', 'suppliers'].includes(tab) ? (
              <SavedPartyLines
                key={tab}
                lines={savedLines.filter((line) => lineSection(line) === tab)}
                section={tab}
                batch={batch ?? { status: 'Draft' }}
              />
            ) : (
              <BalanceGrid
                key={tab}
                rows={savedLines
                  .filter((line) => lineSection(line) === tab)
                  .map((line) => ({
                    ...line,
                    label:
                      line.accountNameAr ??
                      line.accountName ??
                      `حساب ${line.accountID}`,
                  }))}
                drafts={{}}
                disabled
                bank={tab === 'banks'}
                general={tab === 'general'}
              />
            )
          ) : (
            <>
              {tab === 'customers' && (
                <>
                  <CustomerImport />
                  <PartyTree
                    kind="customers"
                    drafts={drafts}
                    onChange={changeLine}
                    disabled={busy || !access.canCreate}
                  />
                </>
              )}
              {tab === 'suppliers' && (
                <>
                  <BatchAgingImport
                    key={form.financialPeriodID}
                    periodId={form.financialPeriodID}
                    onBusyChange={setImportBusy}
                    onImported={() =>
                      setImportedPeriods((previous) => ({
                        ...previous,
                        [form.financialPeriodID]: true,
                      }))
                    }
                    disabled={
                      busy ||
                      !access.canCreate ||
                      importedPeriods[form.financialPeriodID]
                    }
                    hasSupplierDrafts={Object.values(drafts).some(
                      (line) =>
                        line.supplierID != null &&
                        (Number(line.openingDebit) > 0 ||
                          Number(line.openingCredit) > 0)
                    )}
                  />
                  <PartyTree
                    kind="suppliers"
                    drafts={drafts}
                    onChange={changeLine}
                    disabled={
                      busy ||
                      !access.canCreate ||
                      importedPeriods[form.financialPeriodID]
                    }
                  />
                </>
              )}
              {['general', 'banks', 'cash'].includes(tab) && (
                <LookupBalances
                  tab={tab}
                  drafts={drafts}
                  onChange={changeLine}
                  disabled={busy || !access.canCreate}
                />
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
};
const OpeningBatchPage = () => {
  const { id } = useParams();
  const query = useQuery({
    queryKey: ['opening-balances', 'batch', id],
    queryFn: ({ signal }) => getOpeningBatch(id, signal),
    enabled: Boolean(id),
  });
  if (!id) return <OpeningBatchEditor key="new" />;
  return (
    <QueryState query={query}>
      {query.data && (
        <OpeningBatchEditor
          key={id}
          id={id}
          batch={query.data?.batch ?? query.data}
        />
      )}
    </QueryState>
  );
};
export default OpeningBatchPage;
