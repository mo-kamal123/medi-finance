import i18n from '../../../app/i18n/index.js';
import { useTranslation } from 'react-i18next';
import { accountingName } from '../accounting-i18n.js';
import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { FileCheck, RefreshCw } from 'lucide-react';
import Breadcrumb from '../../../shared/ui/breadcrumb';
import SearchableSelect from '../../../shared/ui/searchable-select';
import AdditionalFilters from '../../../shared/ui/additional-filters';
import Table from '../../../shared/ui/table';
import PageLoader from '../../../shared/ui/page-loader';
import { formatDate } from '../../../shared/utils/formatters';
import { getErrorMessage, toast } from '../../../shared/lib/toast';
import { useFinancialPeriods } from '../../transactions/invoices/shared/hooks/invoices.queries';
import ReportResults from '../../reports/general-accounts/report-results';
import ClosureActionForm from './closure-action-form';
import {
  getFinancialClosings,
  closeFinancialPeriod,
  yearEndClosing,
  reopenFinancialClosing,
} from './financial-closings.api';
import {
  canReopenClosure,
  closureId,
  closureIsActive,
  closureRows,
  closureType,
  closureTypeLabel,
  periodId,
  periodLabel,
} from './financial-closings.utils';
const actionLabels = {
  get Close() {
    return i18n.t('accounting:labels.confirmClosing');
  },
  get YearEnd() {
    return i18n.t('accounting:labels.confirmYearEndClosing');
  },
  get Reopen() {
    return i18n.t('accounting:labels.confirmReopening');
  },
};
const FinancialClosingsPage = () => {
  const { t } = useTranslation('accounting');
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => ({
    financialPeriodId: /^\d+$/.test(searchParams.get('financialPeriodId') ?? '')
      ? searchParams.get('financialPeriodId')
      : '',
    activeOnly: true,
  }));
  const [operation, setOperation] = useState('List');
  const [target, setTarget] = useState(null);
  const [review, setReview] = useState(null);
  const [result, setResult] = useState(null);
  const [formVersion, setFormVersion] = useState(0);
  const submitting = useRef(false);
  const actionFormRef = useRef(null);
  useEffect(() => {
    if (operation === 'Reopen' && target && !review)
      actionFormRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
  }, [operation, target, review]);
  const queryClient = useQueryClient();
  const periodsQuery = useFinancialPeriods();
  const periods = periodsQuery.data ?? [];
  const list = useQuery({
    queryKey: ['financial-closings', filters],
    queryFn: ({ signal }) => getFinancialClosings(filters, signal),
  });
  const rows = closureRows(list.data);
  const mutation = useMutation({
    retry: false,
    mutationFn: (action) =>
      action.operation === 'Close'
        ? closeFinancialPeriod(action.payload)
        : action.operation === 'YearEnd'
          ? yearEndClosing(action.payload)
          : reopenFinancialClosing({
              id: action.id,
              ...action.payload,
            }),
    onSuccess: async (data, action) => {
      setResult({
        data,
        operation: action.operation,
      });
      setReview(null);
      setTarget(null);
      setFormVersion((previous) => previous + 1);
      const keys = [
        ['financial-closings'],
        ['invoices'],
        ['journalEntries'],
        ['journalEntry'],
        ['general-account-report'],
        ['general-ledger'],
        ['trial-balance'],
        ['opening-balances'],
        ['balance-sheet'],
        ['income-statement'],
        ['dashboard'],
      ];
      await Promise.all(
        keys.map((queryKey) =>
          queryClient.invalidateQueries({
            queryKey,
          })
        )
      );
      toast.success(
        action.operation === 'Reopen'
          ? t('accounting:labels.closingReopenedSuccessfully')
          : t('accounting:labels.closingCompletedSuccessfully')
      );
    },
    onError: (error) =>
      toast.error(
        getErrorMessage(error, t('accounting:labels.unableToCompleteTheAction'))
      ),
    onSettled: () => {
      submitting.current = false;
    },
  });
  const busy = mutation.isPending;
  const switchOperation = (value) => {
    setOperation(value);
    setReview(null);
    mutation.reset();
    if (value !== 'Reopen') setTarget(null);
  };
  const confirm = () => {
    if (!review || busy || submitting.current) return;
    submitting.current = true;
    mutation.mutate(review);
  };
  const columns = [
    {
      header: t('accounting:labels.closingNumber'),
      key: 'id',
      type: 'custom',
      render: closureId,
    },
    {
      header: t('accounting:labels.financialPeriod'),
      key: 'financialPeriodID',
      type: 'custom',
      render: (row) =>
        accountingName(row, 'financialPeriodName') ||
        accountingName(row, 'periodName') ||
        periodLabel(
          periods.find(
            (period) =>
              Number(periodId(period)) ===
              Number(row.financialPeriodID ?? row.financialPeriodId)
          )
        ) ||
        row.financialPeriodID ||
        row.financialPeriodId ||
        '-',
    },
    {
      header: t('accounting:labels.closingType'),
      key: 'closureType',
      type: 'custom',
      render: closureTypeLabel,
    },
    {
      header: t('accounting:labels.fromDate'),
      key: 'fromDate',
      type: 'custom',
      render: (row) => formatDate(row.fromDate),
    },
    {
      header: t('accounting:labels.toDate'),
      key: 'toDate',
      type: 'custom',
      render: (row) => formatDate(row.toDate),
    },
    {
      header: t('accounting:labels.reason'),
      key: 'reason',
    },
    {
      header: t('accounting:labels.status'),
      key: 'isActive',
      type: 'custom',
      render: (row) =>
        closureIsActive(row, filters.activeOnly)
          ? t('accounting:labels.active')
          : row.reopenedAt || row.isReopened
            ? t('accounting:labels.reopened')
            : t('accounting:labels.inactive'),
    },
    {
      header: t('accounting:labels.detailsAndHistory'),
      key: 'details',
      type: 'custom',
      render: (row) => (
        <details className="min-w-48 text-start">
          <summary className="cursor-pointer text-primary">
            {t('accounting:labels.showDetails')}
          </summary>
          <div className="mt-3">
            <ReportResults value={row} />
          </div>
        </details>
      ),
    },
    {
      header: t('accounting:labels.action'),
      key: 'actions',
      type: 'custom',
      render: (row) =>
        canReopenClosure(row, filters.activeOnly) ? (
          <button
            type="button"
            disabled={busy}
            className="whitespace-nowrap rounded-lg border border-primary/30 px-3 py-2 text-primary disabled:opacity-50"
            onClick={() => {
              mutation.reset();
              setReview(null);
              setTarget(row);
              setOperation('Reopen');
            }}
          >
            {t('accounting:labels.reopen')}
          </button>
        ) : closureType(row) === 'YearEnd' ? (
          <span className="text-xs text-gray-500">
            {t('accounting:labels.yearEndClosingCannotBeReopenedHere')}
          </span>
        ) : (
          '—'
        ),
    },
  ];
  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[
          {
            label: t('accounting:labels.accounting'),
          },
          {
            label: t('accounting:labels.financialClosings'),
          },
        ]}
      />
      <header className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-6">
        <FileCheck size={24} className="text-primary" />
        <h1 className="text-2xl font-bold">
          {t('accounting:labels.financialClosings')}
        </h1>
        <div className="ms-auto w-full sm:w-72">
          <SearchableSelect
            label={t('accounting:labels.actionType')}
            disabled={busy}
            value={operation}
            options={[
              {
                value: 'List',
                label: t('accounting:labels.viewClosings'),
              },
              {
                value: 'Close',
                label: t('accounting:labels.monthlyOrPeriodClosing'),
              },
              {
                value: 'YearEnd',
                label: t('accounting:labels.yearEndClosing2'),
              },
              {
                value: 'Reopen',
                label: t('accounting:labels.reopenAClosing'),
              },
            ]}
            onChange={(event) => switchOperation(event.target.value)}
          />
        </div>
      </header>
      <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-full sm:max-w-md">
            <SearchableSelect
              label={t('accounting:labels.financialPeriod')}
              disabled={busy || periodsQuery.isPending}
              placeholder={t('accounting:labels.allPeriods')}
              value={filters.financialPeriodId}
              options={periods.map((period) => ({
                value: String(periodId(period)),
                label: periodLabel(period),
              }))}
              onChange={(event) =>
                setFilters((previous) => ({
                  ...previous,
                  financialPeriodId: event.target.value,
                }))
              }
            />
          </div>
          <button
            type="button"
            disabled={busy || list.isFetching}
            onClick={() => list.refetch()}
            className="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={list.isFetching ? 'animate-spin' : ''}
            />
            {t('accounting:labels.refreshHistory')}
          </button>
        </div>
        <AdditionalFilters>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={filters.activeOnly}
              disabled={busy}
              onChange={(event) =>
                setFilters((previous) => ({
                  ...previous,
                  activeOnly: event.target.checked,
                }))
              }
            />
            {t('accounting:labels.activeClosingsOnly')}
          </label>
        </AdditionalFilters>
      </section>
      {periodsQuery.isError && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
          {t('accounting:labels.unableToLoadFinancialPeriods')}{' '}
          <button
            type="button"
            className="underline"
            onClick={() => periodsQuery.refetch()}
          >
            {t('accounting:labels.retry')}
          </button>
        </div>
      )}
      <div ref={actionFormRef} hidden={Boolean(review)}>
        {operation !== 'List' &&
          !periodsQuery.isPending &&
          !periodsQuery.isError && (
            <ClosureActionForm
              key={`${operation}:${closureId(target) ?? ''}:${formVersion}`}
              operation={operation}
              periods={periods}
              initialPeriodId={filters.financialPeriodId}
              closure={target}
              activeOnly={filters.activeOnly}
              busy={busy}
              onReview={(action) => {
                mutation.reset();
                setResult(null);
                setReview(action);
              }}
            />
          )}
      </div>
      {review && (
        <section
          className="space-y-4 rounded-xl border border-amber-300 bg-amber-50 p-5"
          aria-labelledby="closing-review-title"
        >
          <h2 id="closing-review-title" className="text-lg font-bold">
            {t('accounting:labels.reviewBeforeProceeding')}
          </h2>
          <p className="text-sm">
            {review.operation === 'YearEnd'
              ? t(
                  'accounting:messages.closingAndOpeningBalanceEntriesWillBeCreatedAnd'
                )
              : review.operation === 'Close'
                ? t(
                    'accounting:messages.theSelectedDatesWillBeLockedWithoutCreatingA'
                  )
                : t(
                    'accounting:messages.theSelectedClosingWillBeReopenedForTheFollowing'
                  )}
          </p>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            {review.operation !== 'Reopen' && (
              <>
                <div>
                  <dt className="text-gray-600">
                    {t('accounting:labels.currentPeriod')}
                  </dt>
                  <dd className="font-semibold">
                    {review.currentPeriodName ||
                      review.payload.financialPeriodID}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-600">
                    {t('accounting:labels.newPeriod')}
                  </dt>
                  <dd className="font-semibold">
                    {review.nextPeriodName ||
                      review.payload.nextFinancialPeriodID}
                  </dd>
                </div>
              </>
            )}
            {review.operation === 'Close' && (
              <>
                <div>
                  <dt className="text-gray-600">
                    {t('accounting:labels.closingType')}
                  </dt>
                  <dd>
                    {review.payload.closureType === 'Monthly'
                      ? t('accounting:labels.monthly')
                      : t('accounting:labels.period')}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-600">
                    {t('accounting:labels.fromDate')}
                  </dt>
                  <dd>{formatDate(review.payload.fromDate)}</dd>
                </div>
                <div>
                  <dt className="text-gray-600">
                    {t('accounting:labels.toDate')}
                  </dt>
                  <dd>{formatDate(review.payload.toDate)}</dd>
                </div>
              </>
            )}
            {review.operation === 'YearEnd' && (
              <>
                <div>
                  <dt className="text-gray-600">
                    {t('accounting:labels.retainedEarningsAccount')}
                  </dt>
                  <dd>{review.payload.retainedEarningsAccountID}</dd>
                </div>
              </>
            )}
            {review.operation === 'Reopen' && (
              <div>
                <dt className="text-gray-600">
                  {t('accounting:labels.closingNumber')}
                </dt>
                <dd>{review.id}</dd>
              </div>
            )}
            <div className="sm:col-span-2">
              <dt className="text-gray-600">{t('accounting:labels.reason')}</dt>
              <dd className="whitespace-pre-wrap font-semibold">
                {review.payload.reason}
              </dd>
            </div>
          </dl>
          <div className="flex gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={confirm}
              className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              {busy && <RefreshCw size={16} className="animate-spin" />}
              {busy
                ? t('accounting:labels.processing')
                : actionLabels[review.operation]}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setReview(null);
                mutation.reset();
              }}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 disabled:opacity-50"
            >
              {t('accounting:labels.backToEditing')}
            </button>
          </div>
        </section>
      )}
      {mutation.error && (
        <section
          role="alert"
          className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700"
        >
          <p>
            {getErrorMessage(
              mutation.error,
              t('accounting:labels.unableToCompleteTheAction')
            )}
          </p>
          {mutation.error.response?.data &&
            typeof mutation.error.response.data === 'object' && (
              <ReportResults value={mutation.error.response.data} />
            )}
        </section>
      )}
      {result && (
        <section className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
          <h2 className="text-lg font-bold text-emerald-800">
            {result.operation === 'YearEnd'
              ? t('accounting:labels.yearEndClosingResultsAndGeneratedEntries')
              : result.operation === 'Reopen'
                ? t('accounting:labels.reopeningResults')
                : t('accounting:labels.closingResults')}
          </h2>
          {result.data != null && <ReportResults value={result.data} />}
        </section>
      )}
      <section className="space-y-4">
        <h2 className="text-lg font-bold">
          {t('accounting:labels.closingAndReopeningHistory')}
        </h2>
        {list.isPending ? (
          <PageLoader label={t('accounting:labels.loadingClosings')} />
        ) : list.error ? (
          <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
            {getErrorMessage(
              list.error,
              t('accounting:labels.unableToLoadHistory')
            )}{' '}
            <button
              type="button"
              className="underline"
              onClick={() => list.refetch()}
            >
              {t('accounting:labels.retry')}
            </button>
          </div>
        ) : (
          <Table
            columns={columns}
            data={rows}
            loading={list.isFetching}
            emptyMessage={t('accounting:labels.noClosingsMatchTheFilters')}
          />
        )}
      </section>
    </div>
  );
};
export default FinancialClosingsPage;
