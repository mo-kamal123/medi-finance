import {
  accountingReportsT,
  accountingReportsCurrency as formatCurrency,
  accountingReportsLanguage,
  accountingReportsDir,
  accountingReportsLookup,
  accountingReportsName,
  payablesStatusLabel,
  payablesMethodLabel,
} from '../../accounting-reports-i18n.js';
import { useTranslation as useAccountingReportsTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import Breadcrumb from '../../../../../shared/ui/breadcrumb';
import DateRangeFilter from './date-range-filter';
import PayablesSummary from './payables-summary';
import FilterBar from '../../../../../shared/ui/filter-bar';
import Pagination from '../../../../../shared/ui/pagination';
import PartySearchSelect from '../../../../../shared/ui/party-search-select';
import SearchableSelect from '../../../../../shared/ui/searchable-select';
import Table from '../../../../../shared/ui/report-table';
import { formatDate } from '../../../../../shared/utils/report-formatters';
import {
  getMediconsultPayables,
  getMediconsultPayablesLookup,
} from '../api/mediconsult-payables.api';
const getReportTitle = () =>
  accountingReportsT('accountingReports:labels.mediconsultPayablesReport');
const lookupFilters = [
  {
    key: 'Governorate',
    get label() {
      return accountingReportsT('accountingReports:labels.governorate');
    },
    lookup: 'mediconsult-payables/governorates',
  },
  {
    key: 'Category',
    get label() {
      return accountingReportsT('accountingReports:labels.category');
    },
    lookup: 'supplier-category',
  },
  {
    key: 'ProviderType',
    get label() {
      return accountingReportsT('accountingReports:labels.type');
    },
    lookup: 'supplier-type',
  },
  {
    key: 'Operation',
    get label() {
      return accountingReportsT('accountingReports:labels.operation');
    },
    lookup: 'supplier-operation',
  },
  {
    key: 'Network',
    get label() {
      return accountingReportsT('accountingReports:labels.networkImportance');
    },
    lookup: 'supplier-network',
  },
];
const paymentStatuses = [
  {
    value: '',
    get label() {
      return accountingReportsT('accountingReports:labels.allStatuses');
    },
  },
  {
    value: 'Unpaid',
    get label() {
      return accountingReportsT('accountingReports:labels.unpaid');
    },
  },
  {
    value: 'PartiallyPaid',
    get label() {
      return accountingReportsT('accountingReports:labels.partiallyPaid');
    },
  },
  {
    value: 'Paid',
    get label() {
      return accountingReportsT('accountingReports:labels.paid');
    },
  },
];
const displayAmount = (value) => (value == null ? '—' : formatCurrency(value));
const amountColumn = (header, key, getValue = (row) => row[key]) => ({
  header,
  key,
  type: 'custom',
  render: (row) => (
    <span dir="ltr" className="inline-block tabular-nums">
      {displayAmount(getValue(row))}
    </span>
  ),
});
const paymentStatusStyles = {
  Unpaid: 'border-red-200 bg-red-50 text-red-700',
  PartiallyPaid: 'border-amber-200 bg-amber-50 text-amber-700',
  Paid: 'border-emerald-200 bg-emerald-50 text-emerald-700',
};
const getColumns = () => [
  {
    get header() {
      return accountingReportsT('accountingReports:labels.governorate');
    },
    key: 'governorate',
    type: 'custom',
    render: (row) => {
      const name = accountingReportsName(row, 'governorate');
      return String(name).trim().toUpperCase() === 'N/A' ? '-' : name;
    },
  },
  {
    get header() {
      return accountingReportsT('accountingReports:labels.supplier');
    },
    key: 'supplierName',
  },
  {
    get header() {
      return accountingReportsT('accountingReports:labels.batchNumber');
    },
    key: 'BatchNumber',
  },
  {
    get header() {
      return accountingReportsT('accountingReports:labels.batchDate');
    },
    key: 'batchDate',
    type: 'custom',
    render: (row) => formatDate(row.batchDate) || '—',
  },
  {
    get header() {
      return accountingReportsT('accountingReports:labels.dueDate');
    },
    key: 'lastPaymentDate',
    type: 'custom',
    render: (row) => formatDate(row.lastPaymentDate) || '—',
  },
  {
    get header() {
      return accountingReportsT('accountingReports:labels.invoiceTotal');
    },
    key: 'totalAmount',
    type: 'custom',
    render: (row) => (
      <span
        dir="ltr"
        className="inline-block font-semibold text-primary tabular-nums"
      >
        {displayAmount(row.totalAmount)}
      </span>
    ),
  },
  amountColumn(
    accountingReportsT('accountingReports:labels.amountBeforeCopayment'),
    'totalBeforeCopayment'
  ),
  amountColumn(
    accountingReportsT('accountingReports:labels.contractDiscount'),
    'earnedDiscount'
  ),
  amountColumn(
    accountingReportsT('accountingReports:labels.technicalReviewDiscount'),
    'technicalDiscount'
  ),
  amountColumn(
    accountingReportsT('accountingReports:labels.copayment'),
    'copayment'
  ),
  amountColumn(
    accountingReportsT('accountingReports:labels.tax'),
    'taxDeduction'
  ),
  amountColumn(
    accountingReportsT('accountingReports:labels.administrativeFees'),
    'administrativeDeduction'
  ),
  amountColumn(
    accountingReportsT('accountingReports:labels.amountDue'),
    'amountDue'
  ),
  {
    get header() {
      return accountingReportsT('accountingReports:labels.paidAmount');
    },
    key: 'paidAmount',
    type: 'custom',
    render: (row) => (
      <span
        dir="ltr"
        className="inline-block font-semibold text-emerald-700 tabular-nums"
      >
        {displayAmount(row.paidAmount)}
      </span>
    ),
  },
  {
    get header() {
      return accountingReportsT('accountingReports:labels.remainingAmount');
    },
    key: 'remainingAmount',
    type: 'custom',
    render: (row) => (
      <span
        dir="ltr"
        className={`inline-block font-semibold tabular-nums ${row.remainingAmount == null ? 'text-gray-500' : Number(row.remainingAmount) === 0 ? 'text-emerald-700' : 'text-red-700'}`}
      >
        {displayAmount(row.remainingAmount)}
      </span>
    ),
  },
  {
    get header() {
      return accountingReportsT('accountingReports:labels.status');
    },
    key: 'paymentStatusName',
    type: 'custom',
    render: (row) => (
      <span
        className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${paymentStatusStyles[row.paymentStatus] ?? 'border-gray-200 bg-gray-50 text-gray-600'}`}
      >
        {payablesStatusLabel(row)}
      </span>
    ),
  },
  {
    get header() {
      return accountingReportsT('accountingReports:labels.operation');
    },
    key: 'operation',
  },
  {
    get header() {
      return accountingReportsT('accountingReports:labels.category');
    },
    key: 'category',
  },
  {
    get header() {
      return accountingReportsT('accountingReports:labels.type');
    },
    key: 'providerType',
  },
  {
    get header() {
      return accountingReportsT('accountingReports:labels.paymentMethod');
    },
    key: 'paymentMethod',
  },
  {
    get header() {
      return accountingReportsT('accountingReports:labels.networkImportance');
    },
    key: 'network',
  },
];
const MediconsultPayablesPage = () => {
  const { t: managementT } =
    useAccountingReportsTranslation('accountingReports');
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [draft, setDraft] = useState({});
  const [filters, setFilters] = useState({});
  const lookupQueries = useQueries({
    queries: lookupFilters.map(({ lookup }) => ({
      queryKey: ['lookups', lookup],
      queryFn: ({ signal }) => getMediconsultPayablesLookup(lookup, signal),
      staleTime: 5 * 60 * 1000,
    })),
  });
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters(draft);
      setPageNumber(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [draft]);
  const filterField = (key) => ({
    value: draft[key] ?? '',
    onChange: (event) =>
      setDraft((previous) => ({
        ...previous,
        [key]: String(event.target.value ?? ''),
      })),
  });
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: [
      'reports',
      'mediconsult-payables',
      pageNumber,
      pageSize,
      filters,
    ],
    queryFn: ({ signal }) =>
      getMediconsultPayables(pageNumber, pageSize, filters, signal),
  });
  return (
    <div dir={accountingReportsDir()} className="space-y-6 p-6">
      <Breadcrumb
        items={[
          {
            label: managementT('labels.reports'),
          },
          {
            label: getReportTitle(),
          },
        ]}
      />
      {!isError && data?.summary && <PayablesSummary summary={data.summary} />}
      <FilterBar
        gridClassName="xl:grid-cols-4"
        activeCount={
          Object.values(draft).filter((value) => value.trim()).length
        }
        onReset={() => {
          setDraft({});
          setFilters({});
          setPageNumber(1);
        }}
        primaryFilters={[
          <div key="batch-number">
            <label
              htmlFor="payables-batch-number"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              {managementT('labels.batchNumber')}
            </label>
            <input
              id="payables-batch-number"
              type="text"
              placeholder={managementT('labels.searchByBatchNumber')}
              className="min-h-11 w-full rounded-xl border border-gray-200 bg-white px-4 py-2"
              {...filterField('BatchNumber')}
            />
          </div>,
          <div key="year">
            <label
              htmlFor="payables-year"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              {managementT('labels.batchYear')}
            </label>
            <input
              id="payables-year"
              type="number"
              min="1"
              max="9999"
              placeholder={managementT('labels.example2026')}
              className="min-h-11 w-full rounded-xl border border-gray-200 bg-white px-4 py-2"
              {...filterField('Year')}
            />
          </div>,
          <DateRangeFilter
            key="date-range"
            from={draft.FromDate}
            to={draft.ToDate}
            onChange={({ from, to }) =>
              setDraft((previous) => ({
                ...previous,
                FromDate: from,
                ToDate: to,
              }))
            }
          />,
          <div key="supplier">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {managementT('labels.supplier')}
            </label>
            <PartySearchSelect
              type="supplier"
              placeholder={managementT('labels.searchBySupplierName')}
              {...filterField('SupplierId')}
            />
          </div>,
          <SearchableSelect
            key="status"
            label={managementT('labels.paymentStatus')}
            placeholder={managementT('labels.allStatuses')}
            options={paymentStatuses}
            {...filterField('PaymentStatus')}
          />,
          ...lookupFilters.map(({ key, label }, index) => (
            <SearchableSelect
              key={key}
              label={label}
              aria-label={label}
              searchPlaceholder={managementT('labels.searchBy', {
                value1: label,
              })}
              placeholder={
                lookupQueries[index].isPending
                  ? managementT('labels.loading')
                  : managementT('labels.all')
              }
              disabled={lookupQueries[index].isPending}
              options={[
                {
                  value: '',
                  label: managementT('labels.all'),
                },
                ...(lookupQueries[index].data ?? []).map(
                  accountingReportsLookup
                ),
              ]}
              {...filterField(key)}
            />
          )),
        ]}
      />
      {isError ? (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
          {managementT('labels.unableToLoadThePayablesReport')}
          <button
            type="button"
            className="mx-3 underline"
            onClick={() => void refetch()}
          >
            {managementT('labels.retry')}
          </button>
        </div>
      ) : (
        <>
          <Table
            showTopScrollbar
            resizableColumns
            showAllColumns
            showColumnPicker={false}
            tableClassName="whitespace-nowrap"
            presentationLanguage={accountingReportsLanguage()}
            columns={getColumns().map((column) =>
              [
                'supplierName',
                'operation',
                'category',
                'providerType',
                'network',
              ].includes(column.key)
                ? {
                    ...column,
                    type: 'custom',
                    render: (row) => accountingReportsName(row, column.key),
                  }
                : column.key === 'paymentMethod'
                  ? { ...column, type: 'custom', render: payablesMethodLabel }
                  : column
            )}
            data={data?.data ?? []}
            loading={isPending}
            emptyMessage={managementT('labels.noBatchesToDisplay')}
          />
          {data && (
            <Pagination
              currentPage={data.pageNumber}
              totalPages={Math.max(1, data.totalPages)}
              pageSize={data.pageSize}
              onPageChange={setPageNumber}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPageNumber(1);
              }}
            />
          )}
        </>
      )}
    </div>
  );
};
export default MediconsultPayablesPage;
