import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, RefreshCw } from 'lucide-react';
import Breadcrumb from '../../../shared/ui/breadcrumb';
import Table from '../../../shared/ui/table';
import SearchableSelect from '../../../shared/ui/searchable-select';
import { useFinancialPeriods } from '../../transactions/invoices/shared/hooks/invoices.queries';
import {
  periodId,
  periodLabel,
} from '../financial-closings/financial-closings.utils';
import { formatDate } from '../../../shared/utils/formatters';
import { getErrorMessage, toast } from '../../../shared/lib/toast';
import {
  getOpeningBatches,
  getOpeningBatch,
  runBatchAction,
} from './opening-balances.api';
import {
  batchId,
  batchStatus,
  canApproveBatch,
  canValidateBatch,
  getOpeningBalanceAccess,
  serverTotals,
} from './opening-balances.utils';
import {
  Amount,
  StatusBadge,
  BatchActions,
  ErrorPanel,
  QueryState,
} from './opening-balance-ui';

const OpeningBatchesPage = () => {
  const access = getOpeningBalanceAccess(useOutletContext());
  const [period, setPeriod] = useState('');
  const [validation, setValidation] = useState(null);
  const [validationId, setValidationId] = useState(null);
  const periods = useFinancialPeriods();
  const client = useQueryClient();
  const list = useQuery({
    queryKey: ['opening-balances', 'batches', period],
    queryFn: ({ signal }) => getOpeningBatches(period, signal),
  });
  const action = useMutation({
    retry: false,
    mutationFn: async ({ batch, operation }) => {
      if (operation === 'validate' ? !access.canEdit : !access.canPost)
        throw new Error('ليس لديك صلاحية لتنفيذ هذه العملية');
      const response = await getOpeningBatch(batchId(batch));
      const current = response?.batch ?? response;
      if (batchStatus(current) === 'Posted')
        throw new Error('لا يمكن تغيير دفعة مرحّلة');
      if (operation === 'validate' && !canValidateBatch(current))
        throw new Error(
          'التحقق يتطلب مطابقة الميزان وتفاصيل العملاء والموردين من الخادم'
        );
      if (
        operation === 'approve' &&
        !canApproveBatch(
          current,
          false,
          String(batchId(batch)) === String(validationId) ? validation : null
        )
      )
        throw new Error('الاعتماد يتطلب دفعة مراجعة بدون فرق أو أخطاء');
      return runBatchAction(batchId(batch), operation);
    },
    onSuccess: (data, variables) => {
      setValidationId(batchId(variables.batch));
      setValidation(data);
      if (data?.isValid !== false && data?.success !== false)
        toast.success('تم تنفيذ العملية');
    },
    onError: (error, variables) => {
      setValidationId(batchId(variables.batch));
      setValidation(error.response?.data);
    },
    onSettled: () =>
      client.invalidateQueries({ queryKey: ['opening-balances'] }),
  });
  const columns = [
    {
      header: 'رقم الجلسة',
      key: 'batchNumber',
      type: 'custom',
      render: (row) => (
        <Link
          className="font-semibold text-primary underline"
          to={`/opening-balance-batches/${batchId(row)}`}
        >
          {row.batchNumber ?? batchId(row)}
        </Link>
      ),
    },
    {
      header: 'الفترة المالية',
      key: 'financialPeriodID',
      type: 'custom',
      render: (row) =>
        row.financialPeriodNameAr ??
        row.financialPeriodName ??
        periodLabel(
          periods.data?.find(
            (item) =>
              String(periodId(item)) ===
              String(row.financialPeriodID ?? row.financialPeriodId)
          )
        ),
    },
    {
      header: 'تاريخ الافتتاح',
      key: 'openingDate',
      type: 'custom',
      render: (row) => formatDate(row.openingDate),
    },
    ...[
      ['إجمالي المدين', 'debit'],
      ['إجمالي الدائن', 'credit'],
      ['الفرق', 'difference'],
    ].map(([header, key]) => ({
      header,
      key,
      type: 'custom',
      render: (row) => (
        <span
          className={
            key === 'difference' &&
            serverTotals(row)[key] != null &&
            Number(serverTotals(row)[key]) !== 0
              ? 'font-bold text-red-700'
              : ''
          }
        >
          <Amount value={serverTotals(row)[key]} />
        </span>
      ),
    })),
    {
      header: 'الحالة',
      key: 'status',
      type: 'custom',
      render: (row) => <StatusBadge batch={row} />,
    },
    ...[
      ['المنشئ', 'createdBy'],
      ['المعتمد', 'approvedBy'],
      ['المرحّل', 'postedBy'],
    ].flatMap(([header, key]) => [
      {
        header,
        key,
        type: 'custom',
        render: (row) => row[`${key}Name`] ?? row[key] ?? '—',
      },
      {
        header: `تاريخ ${header === 'المنشئ' ? 'الإنشاء' : header === 'المعتمد' ? 'الاعتماد' : 'الترحيل'}`,
        key: `${key}Date`,
        type: 'custom',
        render: (row) =>
          formatDate(
            row[`${key.replace('By', '')}At`] ??
              row[`${key.replace('By', '')}Date`]
          ),
      },
    ]),
    {
      header: 'رقم القيد الناتج',
      key: 'journalEntryNumber',
      type: 'custom',
      render: (row) =>
        row.journalEntryNumber ?? row.openingBalanceJournalEntryNumber ?? '—',
    },
    {
      header: 'الإجراءات',
      key: 'actions',
      type: 'custom',
      render: (row) => (
        <div className="flex min-w-72 flex-wrap gap-2">
          <Link
            to={`/opening-balance-batches/${batchId(row)}`}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
          >
            التفاصيل
          </Link>
          <BatchActions
            batch={row}
            validation={
              String(batchId(row)) === String(validationId) ? validation : null
            }
            busy={action.isPending}
            onAction={(operation) => action.mutate({ batch: row, operation })}
          />
        </div>
      ),
    },
  ];
  return (
    <div className="space-y-6 p-6" dir="rtl">
      <Breadcrumb
        items={[{ label: 'المحاسبة' }, { label: 'إعداد الأرصدة الافتتاحية' }]}
      />
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-6">
        <div>
          <h1 className="text-2xl font-bold">إعداد الأرصدة الافتتاحية</h1>
          <p className="mt-1 text-sm text-gray-500">
            جلسات استيراد أرصدة بداية الفترة ومراجعتها واعتمادها
          </p>
        </div>
        {access.canCreate && (
          <Link
            to="/opening-balance-batches/new"
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-white"
          >
            <Plus size={18} />
            جلسة جديدة
          </Link>
        )}
      </header>
      <div className="flex flex-wrap items-end gap-4 rounded-xl border border-gray-200 bg-white p-5">
        <div className="w-full sm:w-80">
          <SearchableSelect
            label="الفترة المالية"
            placeholder="كل الفترات"
            value={period}
            options={(periods.data ?? []).map((item) => ({
              value: String(periodId(item)),
              label: periodLabel(item),
            }))}
            onChange={(event) => setPeriod(event.target.value)}
          />
        </div>
        <button
          type="button"
          disabled={list.isFetching}
          onClick={() => list.refetch()}
          className="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2"
        >
          <RefreshCw
            size={16}
            className={list.isFetching ? 'animate-spin' : ''}
          />
          تحديث
        </button>
      </div>
      {periods.isError && (
        <p role="alert" className="text-red-700">
          تعذر تحميل الفترات المالية.{' '}
          <button className="underline" onClick={() => periods.refetch()}>
            إعادة المحاولة
          </button>
        </p>
      )}
      <ErrorPanel
        value={validation}
        message={
          action.error && getErrorMessage(action.error, 'تعذر تنفيذ العملية')
        }
      />
      <QueryState query={list}>
        <Table
          columns={columns}
          data={list.data ?? []}
          emptyMessage="لا توجد جلسات لهذه الفترة المالية"
        />
      </QueryState>
      <p className="text-sm text-gray-500">
        الجلسات المرحّلة للعرض فقط. استيراد الملفات وترحيل الجلسات وتحديث السطور
        المحفوظة غير متاحين حاليًا.
      </p>
    </div>
  );
};
export default OpeningBatchesPage;
