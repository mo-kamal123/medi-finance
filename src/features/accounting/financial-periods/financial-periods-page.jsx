import i18n from '../../../app/i18n/index.js';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useOutletContext } from 'react-router-dom';
import { CalendarRange, Plus, RefreshCw, X } from 'lucide-react';
import Breadcrumb from '../../../shared/ui/breadcrumb';
import Table from '../../../shared/ui/table';
import FormInput from '../../../shared/ui/input';
import ConfirmModal from '../../../shared/ui/modal';
import { useDebounce } from '../../../shared/lib/use-debounce';
import { formatDate } from '../../../shared/utils/formatters';
import { getErrorMessage, toast } from '../../../shared/lib/toast';
import {
  getFinancialPeriods,
  getFinancialPeriod,
  saveFinancialPeriod,
  changeFinancialPeriodState,
} from './financial-periods.api';
import {
  buildFinancialPeriodPayload,
  financialPeriodId,
  financialPeriodName,
  periodContainsDate,
  periodState,
  todayInCairo,
} from './financial-periods.utils';
const typeLabels = {
  get Annual() {
    return i18n.t('accounting:labels.annual2');
  },
  get Yearly() {
    return i18n.t('accounting:labels.annual2');
  },
  get Monthly() {
    return i18n.t('accounting:labels.monthly2');
  },
  get Custom() {
    return i18n.t('accounting:labels.custom');
  },
};
const stateLabels = {
  get open() {
    return i18n.t('accounting:labels.open');
  },
  get closed() {
    return i18n.t('accounting:labels.closed');
  },
  get inactive() {
    return i18n.t('accounting:labels.inactive2');
  },
};
const stateTones = {
  open: 'bg-emerald-50 text-emerald-700',
  closed: 'bg-red-50 text-red-700',
  inactive: 'bg-gray-100 text-gray-500',
};
const PeriodStatus = ({ period }) => {
  useTranslation('accounting');
  return (
    <span
      className={`rounded-lg px-3 py-1 text-xs font-bold ${stateTones[periodState(period)]}`}
    >
      {stateLabels[periodState(period)]}
    </span>
  );
};
const invalidatePeriods = (client) =>
  client.invalidateQueries({
    predicate: (query) => query.queryKey.includes('financial-periods'),
  });
const PeriodEditor = ({
  period,
  periodId,
  mode,
  canCreate,
  canEdit,
  onClose,
}) => {
  const { t } = useTranslation('accounting');
  const client = useQueryClient();
  const [values, setValues] = useState(() => ({
    nameAr: period?.nameAr ?? '',
    nameEn: period?.nameEn ?? '',
    periodType: period?.periodType ?? 'Annual',
    startDate: String(period?.startDate ?? '').slice(0, 10),
    endDate: String(period?.endDate ?? '').slice(0, 10),
    isActive: period?.isActive !== false,
  }));
  const [error, setError] = useState('');
  const readonly = mode === 'view' || (mode === 'new' ? !canCreate : !canEdit);
  const mutation = useMutation({
    mutationFn: saveFinancialPeriod,
    retry: false,
    onSuccess: async () => {
      await invalidatePeriods(client);
      toast.success(t('accounting:labels.financialPeriodSaved'));
      onClose();
    },
  });
  const change = (field, value) => {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));
    setError('');
  };
  const submit = (event) => {
    event.preventDefault();
    if (readonly || mutation.isPending) return;
    try {
      setError('');
      mutation.mutate({
        id: mode === 'new' ? undefined : periodId,
        payload: buildFinancialPeriodPayload(values),
      });
    } catch (problem) {
      setError(problem.message);
    }
  };
  return (
    <section
      className="space-y-4 rounded-xl border border-gray-200 bg-white p-5"
      aria-labelledby="period-editor-title"
    >
      <div className="flex items-center justify-between">
        <h2 id="period-editor-title" className="text-lg font-bold">
          {mode === 'new'
            ? t('accounting:labels.createFinancialPeriod')
            : mode === 'view'
              ? t('accounting:labels.financialPeriodDetails')
              : t('accounting:labels.editFinancialPeriod')}
        </h2>
        <button
          type="button"
          disabled={mutation.isPending}
          aria-label={t('accounting:labels.closePeriodDetails')}
          onClick={onClose}
          className="rounded-lg p-2 hover:bg-gray-100"
        >
          <X size={18} />
        </button>
      </div>
      <form noValidate onSubmit={submit} className="space-y-4">
        <fieldset
          disabled={readonly || mutation.isPending}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <FormInput
            id="period-name-ar"
            label={t('accounting:labels.periodNameInArabic')}
            required
            value={values.nameAr}
            onChange={(event) => change('nameAr', event.target.value)}
          />
          <FormInput
            id="period-name-en"
            label={t('accounting:labels.periodNameInEnglish')}
            required
            value={values.nameEn}
            onChange={(event) => change('nameEn', event.target.value)}
          />
          <FormInput
            id="period-type"
            as="select"
            label={t('accounting:labels.periodType')}
            value={values.periodType}
            onChange={(event) => change('periodType', event.target.value)}
          >
            {!['Annual', 'Monthly', 'Custom'].includes(values.periodType) && (
              <option value={values.periodType}>
                {period?.periodTypeNameAr ?? values.periodType}
              </option>
            )}
            {Object.entries(typeLabels)
              .filter(([key]) => key !== 'Yearly')
              .map(([key, label]) => (
                <option value={key} key={key}>
                  {label}
                </option>
              ))}
          </FormInput>
          <FormInput
            id="period-start"
            type="date"
            label={t('accounting:labels.startDate')}
            required
            value={values.startDate}
            onChange={(event) => change('startDate', event.target.value)}
          />
          <FormInput
            id="period-end"
            type="date"
            label={t('accounting:labels.endDate')}
            required
            value={values.endDate}
            onChange={(event) => change('endDate', event.target.value)}
          />
          <label className="flex items-center gap-2 self-end rounded-lg border border-gray-200 p-3 text-sm">
            <input
              type="checkbox"
              checked={values.isActive}
              onChange={(event) => change('isActive', event.target.checked)}
            />
            {t('accounting:labels.activePeriod')}
          </label>
        </fieldset>
        {period && (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <PeriodStatus period={period} />
            <span className="text-gray-500">
              {t('accounting:labels.includesToday')}
              {periodContainsDate(period)
                ? t('accounting:labels.yes')
                : t('accounting:labels.no')}
            </span>
          </div>
        )}
        {(error || mutation.error) && (
          <div
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error ||
              getErrorMessage(
                mutation.error,
                t('accounting:labels.unableToSaveTheFinancialPeriod')
              )}
          </div>
        )}
        {!readonly && (
          <button
            type="submit"
            disabled={mutation.isPending}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            {mutation.isPending
              ? t('accounting:labels.saving')
              : t('accounting:labels.savePeriod')}
          </button>
        )}
      </form>
    </section>
  );
};
const FinancialPeriodsPage = () => {
  const { t } = useTranslation('accounting');
  const permissions = useOutletContext();
  const access = permissions?.FinancialPeriods;
  const canCreate = access?.Create === true;
  const canEdit = access?.Edit === true;
  const client = useQueryClient();
  const [search, setSearch] = useState('');
  const searchName = useDebounce(search.trim(), 300);
  const [selection, setSelection] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [resultError, setResultError] = useState('');
  const list = useQuery({
    queryKey: ['financial-periods', 'list', searchName],
    queryFn: ({ signal }) => getFinancialPeriods(searchName, signal),
  });
  const detail = useQuery({
    queryKey: ['financial-periods', 'detail', selection?.id],
    queryFn: ({ signal }) => getFinancialPeriod(selection.id, signal),
    enabled: Boolean(selection?.id),
  });
  const mutation = useMutation({
    mutationFn: async ({ period, action }) => {
      if (!canEdit)
        throw new Error(
          t('accounting:messages.youDoNotHavePermissionToEditFinancialPeriods')
        );
      return changeFinancialPeriodState({
        id: financialPeriodId(period),
        action,
      });
    },
    retry: false,
    onSuccess: async (_, variables) => {
      setResultError('');
      await invalidatePeriods(client);
      toast.success(
        variables.action === 'close'
          ? t('accounting:labels.financialPeriodClosed')
          : t('accounting:labels.financialPeriodReopened')
      );
    },
    onError: (error) =>
      setResultError(
        getErrorMessage(
          error,
          t('accounting:labels.unableToChangePeriodStatus')
        )
      ),
  });
  const columns = [
    {
      header: t('accounting:labels.periodNameInArabic'),
      key: 'nameAr',
    },
    {
      header: t('accounting:labels.periodNameInEnglish'),
      key: 'nameEn',
    },
    {
      header: t('accounting:labels.periodType'),
      key: 'periodType',
      type: 'custom',
      render: (row) =>
        row.periodTypeNameAr ??
        typeLabels[row.periodType] ??
        row.periodType ??
        '—',
    },
    ...[
      [t('accounting:labels.startDate'), 'startDate'],
      [t('accounting:labels.endDate'), 'endDate'],
    ].map(([header, key]) => ({
      header,
      key,
      type: 'custom',
      render: (row) => formatDate(row[key]),
    })),
    {
      header: t('accounting:labels.status'),
      key: 'state',
      type: 'custom',
      render: (row) => <PeriodStatus period={row} />,
    },
    {
      header: t('accounting:labels.includesToday2'),
      key: 'includesToday',
      type: 'custom',
      render: (row) =>
        periodContainsDate(row) ? (
          <span className="font-bold text-primary">
            {t('accounting:labels.yes')}
          </span>
        ) : (
          t('accounting:labels.no')
        ),
    },
    {
      header: t('accounting:labels.createdOn'),
      key: 'createdAt',
      type: 'custom',
      render: (row) => formatDate(row.createdAt ?? row.createdDate),
    },
    {
      header: t('accounting:labels.createdBy'),
      key: 'createdBy',
      type: 'custom',
      render: (row) => row.createdByName ?? row.createdBy ?? '—',
    },
    {
      header: t('accounting:labels.lastModified'),
      key: 'modifiedAt',
      type: 'custom',
      render: (row) =>
        formatDate(row.modifiedAt ?? row.updatedAt ?? row.modifiedDate),
    },
    {
      header: t('accounting:labels.user'),
      key: 'modifiedBy',
      type: 'custom',
      render: (row) =>
        row.modifiedByName ??
        row.updatedByName ??
        row.modifiedBy ??
        row.updatedBy ??
        '—',
    },
    {
      header: t('accounting:labels.actions'),
      key: 'actions',
      type: 'custom',
      render: (row) => (
        <div className="flex min-w-64 gap-2">
          <button
            type="button"
            onClick={() =>
              setSelection({
                id: financialPeriodId(row),
                mode: 'view',
              })
            }
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-primary"
          >
            {t('accounting:labels.view')}
          </button>
          <button
            type="button"
            disabled={!canEdit || mutation.isPending}
            onClick={() =>
              setSelection({
                id: financialPeriodId(row),
                mode: 'edit',
              })
            }
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm disabled:opacity-40"
          >
            {t('accounting:labels.edit')}
          </button>
          <button
            type="button"
            disabled={
              !canEdit || mutation.isPending || periodState(row) === 'inactive'
            }
            onClick={() =>
              setConfirmation({
                period: row,
                action:
                  row.isClosed === true || periodState(row) === 'closed'
                    ? 'reopen'
                    : 'close',
              })
            }
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm disabled:opacity-40"
          >
            {row.isClosed === true || periodState(row) === 'closed'
              ? t('accounting:labels.reopen2')
              : t('accounting:labels.close')}
          </button>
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
            label: t('accounting:labels.financialPeriods'),
          },
        ]}
      />
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/5 p-3 text-primary">
            <CalendarRange size={25} />
          </div>
          <div>
            <h1 className="text-2xl font-bold">
              {t('accounting:labels.financialPeriods')}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              {t('accounting:labels.managePeriodsClosingAndReopeningToday')}{' '}
              {formatDate(todayInCairo())}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={!canCreate || mutation.isPending}
          onClick={() =>
            setSelection({
              mode: 'new',
            })
          }
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm text-white disabled:opacity-40"
        >
          <Plus size={17} />
          {t('accounting:labels.newPeriod2')}
        </button>
      </header>
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-5">
        <div className="w-full sm:max-w-sm">
          <FormInput
            id="period-search"
            label={t('accounting:labels.searchByPeriodName')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <button
          type="button"
          disabled={list.isFetching}
          onClick={() => list.refetch()}
          className="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm"
        >
          <RefreshCw
            size={15}
            className={list.isFetching ? 'animate-spin' : ''}
          />
          {t('accounting:labels.refresh')}
        </button>
      </div>
      {resultError && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
          {resultError}
        </div>
      )}
      {selection?.mode === 'new' && (
        <PeriodEditor
          key="new"
          mode="new"
          canCreate={canCreate}
          canEdit={canEdit}
          onClose={() => setSelection(null)}
        />
      )}
      {selection?.id &&
        (detail.isPending ? (
          <p role="status">{t('accounting:labels.loadingPeriodDetails')}</p>
        ) : detail.isError ? (
          <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
            {getErrorMessage(
              detail.error,
              t('accounting:labels.unableToLoadThePeriod')
            )}{' '}
            <button
              type="button"
              className="underline"
              onClick={() => detail.refetch()}
            >
              {t('accounting:labels.retry')}
            </button>
          </div>
        ) : (
          <PeriodEditor
            key={`${selection.id}:${selection.mode}:${detail.dataUpdatedAt}`}
            period={detail.data}
            periodId={selection.id}
            mode={selection.mode}
            canCreate={canCreate}
            canEdit={canEdit}
            onClose={() => setSelection(null)}
          />
        ))}
      {list.isPending ? (
        <p role="status" className="p-8 text-center text-gray-500">
          {t('accounting:labels.loadingFinancialPeriods')}
        </p>
      ) : list.isError ? (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
          {getErrorMessage(
            list.error,
            t('accounting:labels.unableToLoadFinancialPeriods2')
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
          data={list.data ?? []}
          emptyMessage={t(
            'accounting:labels.noFinancialPeriodsMatchYourSearch'
          )}
        />
      )}
      <ConfirmModal
        isOpen={Boolean(confirmation)}
        onClose={() => setConfirmation(null)}
        onConfirm={() => mutation.mutate(confirmation)}
        isLoading={mutation.isPending}
        title={
          confirmation?.action === 'close'
            ? t('accounting:labels.confirmPeriodClosing')
            : t('accounting:labels.confirmPeriodReopening')
        }
        description={`${financialPeriodName(confirmation?.period)}: ${confirmation?.action === 'close' ? t('accounting:messages.thePeriodWillBeClosedAndTransactionsWithinIt') : t('accounting:messages.thePeriodWillBeAvailableForTransactionsAgainAccording')}`}
        confirmText={
          confirmation?.action === 'close'
            ? t('accounting:labels.closePeriod')
            : t('accounting:labels.reopen')
        }
        loadingText={t('accounting:labels.processing')}
      />
    </div>
  );
};
export default FinancialPeriodsPage;
