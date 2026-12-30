import { accountingName } from '../accounting-i18n.js';
import i18n from '../../../app/i18n/index.js';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation('accounting');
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
        throw new Error(
          t('accounting:messages.youDoNotHavePermissionToPerformThisAction')
        );
      const response = await getOpeningBatch(batchId(batch));
      const current = response?.batch ?? response;
      if (batchStatus(current) === 'Posted')
        throw new Error(t('accounting:labels.aPostedBatchCannotBeChanged'));
      if (operation === 'validate' && !canValidateBatch(current))
        throw new Error(
          t(
            'accounting:messages.validationRequiresReconciliationOfTheTrialBalanceAndCustomer'
          )
        );
      if (
        operation === 'approve' &&
        !canApproveBatch(
          current,
          false,
          String(batchId(batch)) === String(validationId) ? validation : null
        )
      )
        throw new Error(
          t(
            'accounting:messages.approvalRequiresAValidatedBatchWithNoDifferencesOr'
          )
        );
      return runBatchAction(batchId(batch), operation);
    },
    onSuccess: (data, variables) => {
      setValidationId(batchId(variables.batch));
      setValidation(data);
      if (data?.isValid !== false && data?.success !== false)
        toast.success(t('accounting:labels.actionCompleted'));
    },
    onError: (error, variables) => {
      setValidationId(batchId(variables.batch));
      setValidation(error.response?.data);
    },
    onSettled: () =>
      client.invalidateQueries({
        queryKey: ['opening-balances'],
      }),
  });
  const columns = [
    {
      header: t('accounting:labels.sessionNumber'),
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
      header: t('accounting:labels.financialPeriod'),
      key: 'financialPeriodID',
      type: 'custom',
      render: (row) =>
        accountingName(row, 'financialPeriodName') ||
        periodLabel(
          periods.data?.find(
            (item) =>
              String(periodId(item)) ===
              String(row.financialPeriodID ?? row.financialPeriodId)
          )
        ),
    },
    {
      header: t('accounting:labels.openingDate'),
      key: 'openingDate',
      type: 'custom',
      render: (row) => formatDate(row.openingDate),
    },
    ...[
      [t('accounting:labels.totalDebit'), 'debit'],
      [t('accounting:labels.totalCredit'), 'credit'],
      [t('accounting:labels.difference'), 'difference'],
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
      header: t('accounting:labels.status'),
      key: 'status',
      type: 'custom',
      render: (row) => <StatusBadge batch={row} />,
    },
    ...[
      [t('accounting:labels.createdBy'), 'createdBy'],
      [t('accounting:labels.approvedBy'), 'approvedBy'],
      [t('accounting:labels.postedBy'), 'postedBy'],
    ].flatMap(([header, key]) => [
      {
        header,
        key,
        type: 'custom',
        render: (row) => row[`${key}Name`] ?? row[key] ?? '—',
      },
      {
        header: t('accounting:messages.date', {
          v0:
            key === 'createdBy'
              ? t('accounting:labels.creation')
              : key === 'approvedBy'
                ? t('accounting:labels.approval')
                : t('accounting:labels.posting'),
        }),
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
      header: t('accounting:labels.generatedEntryNumber'),
      key: 'journalEntryNumber',
      type: 'custom',
      render: (row) =>
        row.journalEntryNumber ?? row.openingBalanceJournalEntryNumber ?? '—',
    },
    {
      header: t('accounting:labels.actions'),
      key: 'actions',
      type: 'custom',
      render: (row) => (
        <div className="flex min-w-72 flex-wrap gap-2">
          <Link
            to={`/opening-balance-batches/${batchId(row)}`}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
          >
            {t('accounting:labels.details')}
          </Link>
          <BatchActions
            batch={row}
            validation={
              String(batchId(row)) === String(validationId) ? validation : null
            }
            busy={action.isPending}
            onAction={(operation) =>
              action.mutate({
                batch: row,
                operation,
              })
            }
          />
        </div>
      ),
    },
  ];
  return (
    <div className="space-y-6 p-6" dir={i18n.dir()}>
      <Breadcrumb
        items={[
          {
            label: t('accounting:labels.accounting'),
          },
          {
            label: t('accounting:labels.openingBalanceSetup'),
          },
        ]}
      />
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-6">
        <div>
          <h1 className="text-2xl font-bold">
            {t('accounting:labels.openingBalanceSetup')}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t(
              'accounting:labels.importReviewAndApproveOpeningBalanceSessions'
            )}
          </p>
        </div>
        {access.canCreate && (
          <Link
            to="/opening-balance-batches/new"
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-white"
          >
            <Plus size={18} />
            {t('accounting:labels.newSession')}
          </Link>
        )}
      </header>
      <div className="flex flex-wrap items-end gap-4 rounded-xl border border-gray-200 bg-white p-5">
        <div className="w-full sm:w-80">
          <SearchableSelect
            label={t('accounting:labels.financialPeriod')}
            placeholder={t('accounting:labels.allPeriods')}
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
          {t('accounting:labels.refresh')}
        </button>
      </div>
      {periods.isError && (
        <p role="alert" className="text-red-700">
          {t('accounting:labels.unableToLoadFinancialPeriods')}{' '}
          <button className="underline" onClick={() => periods.refetch()}>
            {t('accounting:labels.retry')}
          </button>
        </p>
      )}
      <ErrorPanel
        value={validation}
        message={
          action.error &&
          getErrorMessage(
            action.error,
            t('accounting:labels.unableToCompleteTheAction')
          )
        }
      />
      <QueryState query={list}>
        <Table
          columns={columns}
          data={list.data ?? []}
          emptyMessage={t(
            'accounting:labels.noSessionsExistForThisFinancialPeriod'
          )}
        />
      </QueryState>
      <p className="text-sm text-gray-500">
        {t(
          'accounting:messages.postedSessionsAreReadOnlyFileImportsSessionPosting'
        )}
      </p>
    </div>
  );
};
export default OpeningBatchesPage;
