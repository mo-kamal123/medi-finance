import Breadcrumb from '../../../../../shared/ui/breadcrumb';
import { useMemo, useState } from 'react';
import {
  Download,
  FileText,
  ArrowDownLeft,
  ArrowUpRight,
  ExternalLink,
} from 'lucide-react';
import DateInput from '../../../../../shared/ui/date-input';
import SearchableSelect from '../../../../../shared/ui/searchable-select';
import Pagination from '../../../../../shared/ui/pagination';
import Table from '../../../../../shared/ui/report-table';
import FilterBar from '../../../../../shared/ui/filter-bar';
import PageLoader from '../../../../../shared/ui/page-loader';
import {
  formatCurrency,
  formatDate,
} from '../../../../../shared/utils/report-formatters';
import {
  useAllBankAccounts,
  useBanks,
} from '../../../../banking/banks/hooks/banks.queries';
import { useBankTransactionsReport } from '../hooks/bank-transactions.queries';
import { useBankTransactionsReportExport } from '../hooks/use-bank-transactions-report-export';
import { useNavigate, useSearchParams } from 'react-router-dom';

const DEFAULT_FILTERS = {
  bankId: '',
  bankAccountId: '',
  status: '',
  direction: '',
  fromDate: '',
  toDate: '',
  pageNumber: 1,
  pageSize: 20,
};

const STATUS_STYLES = {
  Draft: 'bg-gray-100 text-gray-700',
  Posted: 'bg-emerald-100 text-emerald-700',
  Reconciled: 'bg-sky-100 text-sky-700',
  Cancelled: 'bg-red-100 text-red-700',
};

const STATUS_LABELS = {
  Draft: 'مسودة',
  Posted: 'معتمدة',
  Reconciled: 'مطابقة',
  Cancelled: 'ملغاة',
};

const STATUS_OPTIONS = [
  { value: 'Draft', label: 'مسودة' },
  { value: 'Posted', label: 'معتمدة' },
  { value: 'Reconciled', label: 'مطابقة' },
  { value: 'Cancelled', label: 'ملغاة' },
];

const DIRECTION_OPTIONS = [
  { value: 'In', label: 'وارد' },
  { value: 'Out', label: 'صادر' },
];

const normalizeCollection = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  return [];
};

const getDirectionBadge = (direction, directionName) => {
  const label =
    directionName ||
    (direction === 'In' ? 'وارد' : direction === 'Out' ? 'صادر' : '-');
  const isIn = direction === 'In' || directionName === 'وارد';
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
        isIn ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
      }`}
    >
      {label}
    </span>
  );
};

const getStatusBadge = (status, statusName) => (
  <span
    className={`rounded-full px-3 py-1 text-xs font-medium ${
      STATUS_STYLES[status] || 'bg-gray-100 text-gray-700'
    }`}
  >
    {STATUS_LABELS[status] || statusName || status || '-'}
  </span>
);

const BankTransactionsReportPage = () => {
  const [searchParams] = useSearchParams();
  const urlBankId = searchParams.get('bankId');
  const [filters, setFilters] = useState(() => ({
    ...DEFAULT_FILTERS,
    bankId: urlBankId || '',
  }));
  const { handleExport, isExporting } = useBankTransactionsReportExport();
  const navigate = useNavigate();
  const { data: banks = [] } = useBanks({ pageSize: 100 });
  const { data: accountsResponse = [] } = useAllBankAccounts();

  const bankOptions = useMemo(
    () =>
      (Array.isArray(banks) ? banks : []).map((bank) => ({
        value: String(bank.bankID || bank.id),
        label:
          bank.bankNameAr || bank.bankNameEn || String(bank.bankID || bank.id),
      })),
    [banks]
  );

  const bankAccountOptions = useMemo(() => {
    const list = normalizeCollection(accountsResponse);
    return list
      .filter(
        (account) =>
          !filters.bankId || String(account.bankID) === String(filters.bankId)
      )
      .map((account) => ({
        value: String(account.bankAccountID || account.id),
        label:
          [
            account.bankNameAr || account.bankName,
            account.accountNumber,
            account.accountNameAr || account.accountNameEn,
          ]
            .filter(Boolean)
            .join(' - ') || String(account.bankAccountID || account.id),
      }));
  }, [accountsResponse, filters.bankId]);

  const queryParams = useMemo(
    () => ({
      bankId: filters.bankId,
      bankAccountId: filters.bankAccountId,
      status: filters.status,
      direction: filters.direction,
      fromDate: filters.fromDate,
      toDate: filters.toDate,
      pageNumber: filters.pageNumber,
      pageSize: filters.pageSize,
    }),
    [filters]
  );

  const {
    data: response,
    isLoading,
    isFetching,
  } = useBankTransactionsReport(queryParams);

  const transactions = useMemo(() => response?.data ?? [], [response?.data]);
  const totalCount = Number(response?.totalCount) || transactions.length;
  const totalPages =
    Number(response?.totalPages) ||
    Math.max(
      Math.ceil(totalCount / Math.max(Number(filters.pageSize) || 20, 1)),
      1
    );

  const handleChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      ...(key === 'bankId' ? { bankAccountId: '' } : {}),
      pageNumber: 1,
    }));
  };

  const handleReset = () => {
    setFilters({ ...DEFAULT_FILTERS });
  };

  const handlePageChange = (page) => {
    setFilters((prev) => ({ ...prev, pageNumber: page }));
  };

  const handlePageSizeChange = (value) => {
    setFilters((prev) => ({ ...prev, pageSize: value, pageNumber: 1 }));
  };

  const columns = useMemo(
    () => [
      { header: 'رقم المعاملة', key: 'transactionNumber' },
      {
        header: 'الحساب البنكي',
        key: 'bankAccountName',
        render: (row) => {
          return (
            <span className="inline-flex w-full items-center gap-2 whitespace-nowrap">
              {row.bankNameAr || row.bankName || '-'}
              {row.accountNumber ? `(${row.accountNumber})` : ''}
            </span>
          );
        },
      },
      {
        header: 'التاريخ',
        key: 'transactionDate',
        type: 'custom',
        render: (row) => formatDate(row.transactionDate),
      },
      {
        header: 'النوع',
        key: 'transactionTypeName',
        type: 'custom',
        render: (row) => row.transactionTypeName || row.transactionType || '-',
      },
      {
        header: 'الاتجاه',
        key: 'directionName',
        type: 'custom',
        render: (row) => getDirectionBadge(row.direction, row.directionName),
      },
      {
        header: 'المبلغ',
        key: 'localAmount',
        type: 'custom',
        render: (row) => {
          const isOut =
            row.direction === 'Out' ||
            Number(row.localAmount ?? row.amount) < 0;
          return (
            <span
              className={`inline-flex items-center gap-1 font-semibold ${
                isOut ? 'text-red-600' : 'text-emerald-600'
              }`}
              dir="ltr"
            >
              {isOut ? <ArrowUpRight size={14} /> : <ArrowDownLeft size={14} />}
              {formatCurrency(Math.abs(Number(row.localAmount ?? row.amount)))}
            </span>
          );
        },
      },
      {
        header: 'المرجع',
        key: 'referenceNumber',
        type: 'custom',
        render: (row) => row.referenceNumber || '-',
      },
      {
        header: 'المصدر',
        key: 'sourceTypeName',
        type: 'custom',
        render: (row) => row.sourceTypeName || row.sourceType || '-',
      },
      {
        header: 'رقم الشيك',
        key: 'chequeNumber',
        type: 'custom',
        render: (row) => row.chequeNumber || '-',
      },
      {
        header: 'الحالة',
        key: 'statusName',
        type: 'custom',
        render: (row) => getStatusBadge(row.status, row.statusName),
      },
      {
        header: 'القيد اليومي',
        key: 'journalEntryNumber',
        type: 'custom',
        render: (row) => {
          const entryId = row.journalEntryID ?? row.journalEntryId;
          if (!row.journalEntryNumber && !entryId) return '-';
          return (
            <span
              className="inline-flex items-center gap-2 whitespace-nowrap"
              dir="ltr"
            >
              {entryId ? (
                <button
                  type="button"
                  onClick={() => navigate(`/entries/${entryId}`)}
                  title="عرض تفاصيل القيد"
                  className="text-main inline-flex cursor-pointer font-semibold justify-center items-center gap-2"
                >
                  <ExternalLink size={15} />
                  {row.journalEntryNumber || `قيد ${entryId}`}
                </button>
              ) : null}
            </span>
          );
        },
      },
    ],
    [navigate]
  );

  return (
    <div className="min-w-0 space-y-6 p-6">
      <Breadcrumb
        items={[
          { label: 'التقارير' },
          { label: 'التقارير البنكية' },
          { label: 'حركات البنوك' },
        ]}
      />
      <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-6 ">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <FileText size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">حركات البنوك</h1>
            <p className="mt-1 text-sm text-gray-500">
              عرض جميع الحركات البنكية للحسابات مع الحالة والمصدر والمرجع
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => handleExport(queryParams)}
          disabled={isExporting || (!filters.bankAccountId && !filters.bankId)}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
        >
          <Download size={16} />
          {isExporting ? 'جاري التصدير...' : 'تصدير إكسل'}
        </button>
      </div>

      <FilterBar
        extraLayout="inline"
        primaryFilters={[
          <SearchableSelect
            key="bankId"
            label="البنك"
            value={filters.bankId || ''}
            onChange={(event) => handleChange('bankId', event.target.value)}
            placeholder="اختر البنك..."
            options={bankOptions}
          />,

          <SearchableSelect
            key="bankAccountId"
            label="الحساب البنكي"
            value={filters.bankAccountId || ''}
            onChange={(event) =>
              handleChange('bankAccountId', event.target.value)
            }
            placeholder="اختر الحساب البنكي..."
            options={bankAccountOptions}
            disabled={!filters.bankId}
          />,

          <DateInput
            key="fromDate"
            label="من تاريخ"
            value={filters.fromDate || ''}
            onChange={(event) => handleChange('fromDate', event.target.value)}
          />,

          <DateInput
            key="toDate"
            label="إلى تاريخ"
            value={filters.toDate || ''}
            onChange={(event) => handleChange('toDate', event.target.value)}
          />,
        ]}
        extraFilters={[
          <SearchableSelect
            key="status"
            label="الحالة"
            value={filters.status || ''}
            onChange={(event) => handleChange('status', event.target.value)}
            placeholder="كل الحالات"
            options={STATUS_OPTIONS}
          />,
          <SearchableSelect
            key="direction"
            label="الاتجاه"
            value={filters.direction || ''}
            onChange={(event) => handleChange('direction', event.target.value)}
            placeholder="الكل"
            options={DIRECTION_OPTIONS}
          />,
        ]}
        onReset={handleReset}
        activeCount={
          [
            filters.bankId,
            filters.bankAccountId,
            filters.status,
            filters.direction,
            filters.fromDate,
            filters.toDate,
          ].filter(Boolean).length
        }
        extraCount={[filters.status, filters.direction].filter(Boolean).length}
      />

      {isLoading ? (
        <PageLoader label="جاري تحميل حركات البنوك..." />
      ) : (
        <>
          <div className="min-w-0 overflow-hidden rounded-xl [&_th]:whitespace-nowrap [&_td]:whitespace-nowrap">
            <Table
              columns={columns}
              data={transactions}
              loading={isFetching}
              emptyMessage={
                filters.bankAccountId || filters.bankId
                  ? 'لا توجد حركات لعرضها'
                  : 'اختر بنكاً أو حساباً بنكياً لعرض الحركات'
              }
            />
          </div>

          {(filters.bankAccountId || filters.bankId) && (
            <Pagination
              currentPage={Number(filters.pageNumber) || 1}
              totalPages={totalPages}
              pageSize={Number(filters.pageSize) || 20}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
            />
          )}
        </>
      )}
    </div>
  );
};

export default BankTransactionsReportPage;
