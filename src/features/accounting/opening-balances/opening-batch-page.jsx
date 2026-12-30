import i18n from '../../../app/i18n/index.js';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Link,
  useNavigate,
  useParams,
  useOutletContext,
} from 'react-router-dom';
import { Save, WalletCards, ChevronLeft, ChevronRight } from 'lucide-react';
import Breadcrumb from '../../../shared/ui/breadcrumb';
import FormInput from '../../../shared/ui/input';
import SearchableSelect from '../../../shared/ui/searchable-select';
import { getErrorMessage, toast } from '../../../shared/lib/toast';
import { useFinancialPeriods } from '../../transactions/invoices/shared/hooks/invoices.queries';
import {
  periodId,
  periodLabel,
} from '../financial-closings/financial-closings.utils';
import { periodState } from '../financial-periods/financial-periods.utils';
import {
  batchId,
  batchStatus,
  canApproveBatch,
  canValidateBatch,
  getOpeningSteps,
  getOpeningBalanceAccess,
  createBatchPayload,
  lineKey,
} from './opening-balances.utils';
import {
  createOpeningSession,
  getOpeningBatch,
  getOpeningBatches,
  runBatchAction,
} from './opening-balances.api';
import {
  BatchActions,
  ErrorPanel,
  QueryState,
  StatusBadge,
} from './opening-balance-ui';
import OpeningReview from './opening-review';
import OpeningSessionStage from './opening-session-stages';
import OpeningManualLine from './opening-manual-line';
const OpeningBatchEditor = ({ batch: initialBatch, id }) => {
  const { t } = useTranslation('accounting');
  const access = getOpeningBalanceAccess(useOutletContext());
  const navigate = useNavigate(),
    client = useQueryClient(),
    periods = useFinancialPeriods();
  const [step, setStep] = useState(
    batchStatus(initialBatch) === 'Posted' ? 3 : 0
  );
  const [form, setForm] = useState(() => ({
    financialPeriodID:
      initialBatch?.financialPeriodID ?? initialBatch?.financialPeriodId ?? '',
    openingDate: String(initialBatch?.openingDate ?? '').split('T')[0],
  }));
  const [drafts, setDrafts] = useState([]),
    [manualType, setManualType] = useState(null),
    [validation, setValidation] = useState(null),
    [localError, setLocalError] = useState(''),
    [created, setCreated] = useState(null);
  const batch = initialBatch ?? created;
  const saved = !!id || created !== null;
  const posted = batchStatus(batch) === 'Posted';
  const existing = useQuery({
    queryKey: ['opening-balances', 'batches', String(form.financialPeriodID)],
    queryFn: ({ signal }) => getOpeningBatches(form.financialPeriodID, signal),
    enabled: !saved && !!form.financialPeriodID,
  });
  const existingSession =
    !saved && form.financialPeriodID ? existing.data?.[0] : null;
  const create = useMutation({
    mutationFn: async (payload) => {
      if (!access.canCreate)
        throw new Error(
          t('accounting:messages.youDoNotHavePermissionToCreateOpeningBalances')
        );
      return createOpeningSession(payload);
    },
    retry: false,
    onSuccess: async (data) => {
      const result = data?.batch ?? data;
      setCreated(result ?? {});
      setDrafts([]);
      await client.invalidateQueries({
        queryKey: ['opening-balances'],
      });
      toast.success(t('accounting:labels.openingBalanceSessionSaved'));
      const newId =
        batchId(result) ??
        (Number.isSafeInteger(Number(result)) && Number(result) > 0
          ? Number(result)
          : null);
      if (newId != null)
        navigate('/opening-balance-batches/' + newId, {
          replace: true,
        });
    },
  });
  const action = useMutation({
    mutationFn: async (operation) => {
      if (operation === 'validate' ? !access.canEdit : !access.canPost)
        throw new Error(
          t('accounting:messages.youDoNotHavePermissionToPerformThisAction')
        );
      const response = await getOpeningBatch(id);
      const latest = response?.batch ?? response;
      if (
        operation === 'validate'
          ? !canValidateBatch(latest)
          : !canApproveBatch(latest, false, validation)
      )
        throw new Error(
          t(
            'accounting:messages.thisActionRequiresTrialBalanceReconciliationCustomerAndSupplier'
          )
        );
      return runBatchAction(id, operation);
    },
    retry: false,
    onSuccess: (data) => {
      setValidation(data);
      if (data?.isValid !== false && data?.success !== false)
        toast.success(t('accounting:labels.actionCompleted'));
    },
    onSettled: () =>
      client.invalidateQueries({
        queryKey: ['opening-balances'],
      }),
  });
  const busy = create.isPending || action.isPending;
  const canAdd =
    !saved &&
    !busy &&
    access.canCreate &&
    !!form.financialPeriodID &&
    !!form.openingDate &&
    !existingSession &&
    !existing.isPending &&
    !existing.isError;
  function save() {
    if (saved || busy || !access.canCreate || existingSession) return;
    try {
      const period = periods.data?.find(
        (p) => String(periodId(p)) === String(form.financialPeriodID)
      );
      if (!period || periodState(period) !== 'open')
        throw new Error(t('accounting:labels.selectAnOpenFinancialPeriod'));
      if (
        (period.startDate &&
          form.openingDate < period.startDate.slice(0, 10)) ||
        (period.endDate && form.openingDate > period.endDate.slice(0, 10))
      )
        throw new Error(
          t(
            'accounting:messages.theOpeningDateFallsOutsideTheSelectedFinancialPeriod'
          )
        );
      setLocalError('');
      create.mutate(
        createBatchPayload(form, drafts, {
          allowEmpty: true,
        })
      );
    } catch (error) {
      setLocalError(error.message);
    }
  }
  function addLine(line) {
    if (!canAdd)
      throw new Error(
        t('accounting:messages.linesCannotBeSavedInTheCurrentSessionStatus')
      );
    if (drafts.some((r) => lineKey(r) === lineKey(line)))
      throw new Error(t('accounting:labels.thisLineAlreadyExists'));
    createBatchPayload(form, [...drafts, line]);
    setDrafts((previous) => [
      ...previous,
      {
        ...line,
        localKey: lineKey(line),
      },
    ]);
    setLocalError('');
  }
  const lines = saved ? (batch?.lines ?? []) : drafts;
  return (
    <div className="space-y-6 p-4 sm:p-6" dir={i18n.dir()}>
      <Breadcrumb
        items={[
          {
            label: t('accounting:labels.accounting'),
          },
          {
            label: t('accounting:labels.openingBalanceSessions'),
            to: '/opening-balance-batches',
          },
          {
            label: t('accounting:labels.openingBalanceSetup'),
          },
        ]}
      />
      <header className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary/5 p-3 text-primary">
              <WalletCards size={26} />
            </div>
            <div>
              <h1 className="text-2xl font-bold">
                {t('accounting:labels.openingBalanceSetup')}
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                {t(
                  'accounting:messages.oneSessionPerPeriodImportTheTrialBalanceAnd'
                )}
              </p>
            </div>
          </div>
          <StatusBadge
            batch={
              batch ?? {
                status: 'Draft',
              }
            }
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <SearchableSelect
            label={t('accounting:labels.financialPeriod')}
            required
            disabled={saved || busy || !access.canCreate}
            value={String(form.financialPeriodID)}
            options={(periods.data ?? []).map((p) => ({
              value: String(periodId(p)),
              label: periodLabel(p),
            }))}
            onChange={(e) => {
              const period = periods.data?.find(
                (p) => String(periodId(p)) === e.target.value
              );
              setForm({
                financialPeriodID: e.target.value,
                openingDate: String(period?.startDate ?? '').split('T')[0],
              });
              setValidation(null);
              setLocalError('');
            }}
          />
          <FormInput
            id="opening-date"
            label={t('accounting:labels.openingDate')}
            type="date"
            required
            value={form.openingDate}
            disabled={saved || busy || !access.canCreate}
            onChange={(e) =>
              setForm({
                ...form,
                openingDate: e.target.value,
              })
            }
          />
          {saved && (
            <FormInput
              id="session-number"
              label={t('accounting:labels.sessionNumber')}
              value={
                batch?.batchNumber ??
                batchId(batch) ??
                t('accounting:labels.saved')
              }
              disabled
            />
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {!saved && (
            <button
              type="button"
              onClick={save}
              disabled={
                busy ||
                !access.canCreate ||
                !form.financialPeriodID ||
                !form.openingDate ||
                periods.isPending ||
                periods.isError ||
                existing.isPending ||
                existing.isError ||
                !!existingSession
              }
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm text-white disabled:opacity-40"
            >
              <Save size={16} />
              {create.isPending
                ? t('accounting:labels.saving')
                : t('accounting:labels.saveOpeningBalanceSession')}
            </button>
          )}
          <Link
            to="/opening-balance-batches"
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm"
          >
            {t('accounting:labels.sessionHistory')}
          </Link>
        </div>
        {posted ? (
          <p className="text-sm text-indigo-700">
            {t(
              'accounting:messages.thisSessionIsPostedAndLockedAgainstEditingAnd'
            )}
          </p>
        ) : saved ? (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            {t('accounting:messages.theSessionIsSavedFileImportsAndEditsTo')}
          </p>
        ) : (
          <p className="text-sm text-gray-500">
            {t('accounting:messages.selectAPeriodAndOpeningDateThenSaveThe')}
          </p>
        )}
        {existingSession && (
          <p
            role="alert"
            className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900"
          >
            {t(
              'accounting:messages.anOpeningBalanceSessionExistsForThisPeriod'
            )}{' '}
            <Link
              className="font-bold underline"
              to={'/opening-balance-batches/' + batchId(existingSession)}
            >
              {t('accounting:labels.openExistingSession')}
            </Link>
          </p>
        )}
      </header>
      {periods.isError && (
        <p role="alert" className="text-red-700">
          {t('accounting:labels.unableToLoadFinancialPeriods')}{' '}
          <button onClick={() => periods.refetch()} className="underline">
            {t('accounting:labels.retry')}
          </button>
        </p>
      )}
      {!saved && form.financialPeriodID && existing.isError && (
        <p role="alert" className="text-red-700">
          {t('accounting:messages.unableToCheckWhetherASessionExistsForThis')}{' '}
          <button onClick={() => existing.refetch()} className="underline">
            {t('accounting:labels.retry')}
          </button>
        </p>
      )}
      <ErrorPanel value={batch} />
      <ErrorPanel value={validation} />
      <ErrorPanel
        value={create.error?.response?.data ?? action.error?.response?.data}
        message={
          localError ||
          (create.error &&
            getErrorMessage(
              create.error,
              t('accounting:labels.unableToSaveTheSession')
            )) ||
          (action.error &&
            getErrorMessage(
              action.error,
              t('accounting:labels.unableToCompleteTheAction')
            ))
        }
      />
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <nav
          aria-label={t('accounting:labels.openingBalanceSetupStages')}
          className="grid grid-cols-2 border-b border-gray-200 bg-gray-50 md:grid-cols-4"
        >
          {getOpeningSteps().map((label, index) => (
            <button
              key={label}
              type="button"
              aria-current={step === index ? 'step' : undefined}
              onClick={() => setStep(index)}
              className={
                'flex items-center gap-3 border-b-2 p-4 text-right text-sm font-semibold ' +
                (step === index
                  ? 'border-primary bg-white text-primary'
                  : 'border-transparent text-gray-500')
              }
            >
              <span
                className={
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full ' +
                  (step === index ? 'bg-primary text-white' : 'bg-gray-200')
                }
              >
                {index + 1}
              </span>
              {label}
            </button>
          ))}
        </nav>
        <div className="space-y-5 p-5">
          <h2 className="text-lg font-bold">
            {t('accounting:labels.stage')}
            {step + 1}: {getOpeningSteps()[step]}
          </h2>
          {step === 3 ? (
            <>
              <OpeningReview batch={batch} />
              <BatchActions
                batch={
                  batch ?? {
                    status: 'Draft',
                  }
                }
                dirty={!saved}
                busy={busy}
                validation={validation}
                onAction={(operation) => action.mutate(operation)}
              />
              {!posted && (
                <p className="text-xs text-amber-800">
                  {t(
                    'accounting:messages.validationRequiresABalancedTrialBalanceAndZeroDifferences'
                  )}
                </p>
              )}
            </>
          ) : (
            <OpeningSessionStage
              step={step}
              batch={batch}
              lines={lines}
              canAdd={canAdd}
              onAdd={setManualType}
              onRemove={
                canAdd
                  ? (key) =>
                      setDrafts((prev) =>
                        prev.filter((r) => r.localKey !== key)
                      )
                  : null
              }
            />
          )}
        </div>
        <div className="flex items-center justify-between border-t border-gray-100 p-4">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep(step - 1)}
            className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm disabled:opacity-40"
          >
            <ChevronRight size={16} />
            {t('accounting:labels.previous')}
          </button>
          <span className="text-xs text-gray-400">{step + 1} / 4</span>
          <button
            type="button"
            disabled={step === 3}
            onClick={() => setStep(step + 1)}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm text-white disabled:opacity-40"
          >
            {t('accounting:labels.next')}
            <ChevronLeft size={16} />
          </button>
        </div>
      </section>
      {manualType && (
        <OpeningManualLine
          initialType={manualType}
          form={form}
          onAdd={addLine}
          onClose={() => setManualType(null)}
        />
      )}
    </div>
  );
};
const OpeningBatchPage = () => {
  useTranslation('accounting');
  const { id } = useParams();
  const query = useQuery({
    queryKey: ['opening-balances', 'batch', id],
    queryFn: ({ signal }) => getOpeningBatch(id, signal),
    enabled: !!id,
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
