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
import {
  formatCurrency,
  formatDate,
} from '../../../../../shared/utils/report-formatters';
import {
  getMediconsultPayables,
  getMediconsultPayablesLookup,
} from '../api/mediconsult-payables.api';

const title = 'تقرير ذمم MEDICONSULT';
const lookupFilters = [
  { key: 'Governorate', label: 'المحافظة', lookup: 'mediconsult-payables/governorates' },
  { key: 'Category', label: 'التصنيف', lookup: 'supplier-category' },
  { key: 'ProviderType', label: 'النوع', lookup: 'supplier-type' },
  { key: 'Operation', label: 'التشغيل', lookup: 'supplier-operation' },
  { key: 'Network', label: 'اهميه الشبكه', lookup: 'supplier-network' },
];
const paymentStatuses = [
  { value: '', label: 'جميع الحالات' },
  { value: 'Unpaid', label: 'غير مدفوع' },
  { value: 'PartiallyPaid', label: 'مدفوع جزئياً' },
  { value: 'Paid', label: 'مدفوع' },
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
const columns = [
  {
    header: 'المحافظة',
    key: 'governorate',
    type: 'custom',
    render: (row) =>
      typeof row.governorate === 'string' &&
      row.governorate.trim().toUpperCase() === 'N/A'
        ? '-'
        : row.governorate,
  },
  { header: 'المورد', key: 'supplierName' },
  { header: 'رقم الباتش', key: 'BatchNumber' },
  {
    header: 'تاريخ الباتش',
    key: 'batchDate',
    type: 'custom',
    render: (row) => formatDate(row.batchDate) || '—',
  },
  {
    header: 'تاريخ الاستحقاق',
    key: 'lastPaymentDate',
    type: 'custom',
    render: (row) => formatDate(row.lastPaymentDate) || '—',
  },
  {
    header: 'اجمالي الفاتوره',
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
  amountColumn('المبلغ قبل التحمل', 'totalBeforeCopayment'),
  amountColumn('خصم التعاقد', 'earnedDiscount'),
  amountColumn('خصم المراجعه الفنيه', 'technicalDiscount'),
  amountColumn('التحمل', 'copayment'),
  amountColumn('ضريبه', 'taxDeduction'),
  amountColumn('مصاريف اداريه', 'administrativeDeduction'),
  amountColumn('المبلغ المستحق دفعه', 'amountDue'),
  {
    header: 'المدفوع',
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
    header: 'المتبقي',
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
    header: 'الحاله',
    key: 'paymentStatusName',
    type: 'custom',
    render: (row) => (
      <span
        className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${paymentStatusStyles[row.paymentStatus] ?? 'border-gray-200 bg-gray-50 text-gray-600'}`}
      >
        {row.paymentStatusName ||
          paymentStatuses.find(
            ({ value }) => value && value === row.paymentStatus
          )?.label ||
          row.paymentStatus ||
          '—'}
      </span>
    ),
  },
  { header: 'التشغيل', key: 'operation' },
  { header: 'التصنيف', key: 'category' },
  { header: 'النوع', key: 'providerType' },
  { header: 'طريقة السداد', key: 'paymentMethod' },
  { header: 'اهميه الشبكه', key: 'network' },
];

const MediconsultPayablesPage = () => {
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
    <div className="space-y-6 p-6">
      <Breadcrumb items={[{ label: 'التقارير' }, { label: title }]} />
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
            <label htmlFor="payables-batch-number" className="mb-1 block text-sm font-medium text-gray-700">
              رقم الباتش
            </label>
            <input
              id="payables-batch-number"
              type="text"
              placeholder="ابحث برقم الباتش"
              className="min-h-11 w-full rounded-xl border border-gray-200 bg-white px-4 py-2"
              {...filterField('BatchNumber')}
            />
          </div>,
          <div key="year">
            <label htmlFor="payables-year" className="mb-1 block text-sm font-medium text-gray-700">
              سنة الباتش
            </label>
            <input
              id="payables-year"
              type="number"
              min="1"
              max="9999"
              placeholder="مثال: 2026"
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
              المورد
            </label>
            <PartySearchSelect
              type="supplier"
              placeholder="ابحث باسم المورد"
              {...filterField('SupplierId')}
            />
          </div>,
          <SearchableSelect
            key="status"
            label="حالة الدفع"
            placeholder="جميع الحالات"
            options={paymentStatuses}
            {...filterField('PaymentStatus')}
          />,
          ...lookupFilters.map(({ key, label }, index) => (
            <SearchableSelect
              key={key}
              label={label}
              aria-label={label}
              searchPlaceholder={`ابحث باسم ${label}`}
              placeholder={
                lookupQueries[index].isPending ? 'جارٍ التحميل...' : 'الكل'
              }
              disabled={lookupQueries[index].isPending}
              options={[
                { value: '', label: 'الكل' },
                ...(lookupQueries[index].data ?? []),
              ]}
              {...filterField(key)}
            />
          )),
        ]}
      />
      {isError ? (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
          تعذر تحميل تقرير الذمم.
          <button
            type="button"
            className="mx-3 underline"
            onClick={() => void refetch()}
          >
            إعادة المحاولة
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
            columns={columns}
            data={data?.data ?? []}
            loading={isPending}
            emptyMessage="لا توجد باتشات لعرضها"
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
