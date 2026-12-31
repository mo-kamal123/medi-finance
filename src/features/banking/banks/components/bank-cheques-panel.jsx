import { bankingT, bankingName, bankingLabel } from '../../banking-i18n.js';
import { useTranslation as useBankingTranslation } from 'react-i18next';
import { useMemo, useState } from 'react';
import { Eye, FileText, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Pagination from '../../../../shared/ui/pagination';
import SearchableSelect from '../../../../shared/ui/searchable-select';
import DateInput from '../../../../shared/ui/date-input';
import FormInput from '../../../../shared/ui/input';
import FilterBar from '../../../../shared/ui/filter-bar';
import { useDebounce } from '../../../../shared/lib/use-debounce';
import {
  formatCurrency,
  formatDate,
} from '../../../../shared/utils/formatters';
import { useCheques } from '../../cheques/hooks/cheques.queries';
const EMPTY_FILTERS = {
  searchTerm: '',
  type: '',
  status: '',
  receiptDate: '',
  dueDate: '',
};
const TYPE_OPTIONS = [
  {
    value: '0',
    get label() {
      return bankingT('banking:labels.receipt');
    },
  },
  {
    value: '1',
    get label() {
      return bankingT('banking:labels.payment');
    },
  },
];
const STATUS_OPTIONS = [
  {
    value: '0',
    get label() {
      return bankingT('banking:labels.pending');
    },
  },
  {
    value: '1',
    get label() {
      return bankingT('banking:labels.received');
    },
  },
  {
    value: '2',
    get label() {
      return bankingT('banking:labels.due');
    },
  },
  {
    value: '3',
    get label() {
      return bankingT('banking:labels.cancelled');
    },
  },
];
const STATUS_PALETTE = [
  'bg-sky-100 text-sky-700',
  'bg-amber-100 text-amber-700',
  'bg-emerald-100 text-emerald-700',
  'bg-rose-100 text-rose-700',
  'bg-violet-100 text-violet-700',
  'bg-teal-100 text-teal-700',
  'bg-indigo-100 text-indigo-700',
  'bg-orange-100 text-orange-700',
  'bg-cyan-100 text-cyan-700',
  'bg-lime-100 text-lime-700',
  'bg-fuchsia-100 text-fuchsia-700',
  'bg-blue-100 text-blue-700',
];
const STATUS_STYLES = {
  'تم الاستلام': 'bg-sky-100 text-sky-700',
  'تحت التحصيل': 'bg-amber-100 text-amber-700',
  'تم التحصيل': 'bg-emerald-100 text-emerald-700',
  مرفوض: 'bg-rose-100 text-rose-700',
  مرتد: 'bg-orange-100 text-orange-700',
};
const getStatusStyle = (statusName) => {
  const key = String(statusName || '')
    .trim()
    .toLowerCase();
  if (!key) return 'bg-gray-100 text-gray-700';
  if (STATUS_STYLES[key]) return STATUS_STYLES[key];
  const hash = [...key].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return STATUS_PALETTE[hash % STATUS_PALETTE.length];
};
const PrimaryBadge = ({ children }) => {
  useBankingTranslation('banking');
  return (
    <span className="inline-block whitespace-nowrap rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
      {bankingLabel(children) || '-'}
    </span>
  );
};
const StatusBadge = ({ children, statusKey }) => {
  useBankingTranslation('banking');
  return (
    <span
      className={`inline-block max-w-[120px] truncate whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${getStatusStyle(statusKey ?? children)}`}
    >
      {bankingLabel(children) || '-'}
    </span>
  );
};
const BankChequesPanel = ({ bankId }) => {
  const { t: bankT } = useBankingTranslation('banking');
  const navigate = useNavigate();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const debouncedSearch = useDebounce(filters.searchTerm, 500);
  const { data = [], isLoading } = useCheques();
  const allCheques = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const filteredCheques = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    return allCheques.filter((chq) => {
      if (bankId && String(chq.bankID ?? '') !== String(bankId)) {
        return false;
      }
      if (filters.type !== '') {
        const raw = String(chq.transactionType ?? chq.type);
        if (raw !== String(filters.type) && raw !== filters.type) {
          return false;
        }
      }
      if (filters.status !== '') {
        const raw = String(
          chq.chequeStatusID ?? chq.statusID ?? chq.chequeStatusType ?? ''
        );
        if (raw !== String(filters.status)) {
          return false;
        }
      }
      if (filters.receiptDate && chq.receiptDate) {
        if (String(chq.receiptDate).slice(0, 10) !== filters.receiptDate) {
          return false;
        }
      }
      if (filters.dueDate && chq.dueDate) {
        if (String(chq.dueDate).slice(0, 10) !== filters.dueDate) {
          return false;
        }
      }
      if (term) {
        const haystack = [
          chq.chequeNumber,
          chq.partyNameAr,
          chq.customerNameAr,
          chq.supplierNameAr,
          chq.beneficiaryName,
          chq.branchName,
          String(chq.amount ?? ''),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [allCheques, filters, debouncedSearch, bankId]);
  const pagination = useMemo(() => {
    const start = (pageNumber - 1) * pageSize;
    return {
      items: filteredCheques.slice(start, start + pageSize),
      totalPages: Math.max(1, Math.ceil(filteredCheques.length / pageSize)),
      currentPage: pageNumber,
      pageSize,
    };
  }, [filteredCheques, pageNumber, pageSize]);
  const handleChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
    setPageNumber(1);
  };
  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    setPageNumber(1);
  };
  const activeFilterCount = useMemo(
    () => Object.values(filters).filter((v) => v !== '').length,
    [filters]
  );
  const extraFilterCount = useMemo(
    () =>
      Object.entries(filters)
        .filter(([key]) => key !== 'searchTerm')
        .filter(([, value]) => value !== '').length,
    [filters]
  );
  const primaryFilters = [
    <FormInput
      key="search"
      label={bankT('labels.search')}
      icon={Search}
      value={filters.searchTerm}
      onChange={(event) => handleChange('searchTerm', event.target.value)}
      placeholder={bankT('labels.searchByChequeNumberOrParty')}
      autoFocus
    />,
    <SearchableSelect
      key="type"
      label={bankT('labels.chequeType')}
      value={filters.type || ''}
      onChange={(event) => handleChange('type', event.target.value)}
      placeholder={bankT('labels.all')}
      options={TYPE_OPTIONS}
    />,
    <SearchableSelect
      key="status"
      label={bankT('labels.status')}
      value={filters.status || ''}
      onChange={(event) => handleChange('status', event.target.value)}
      placeholder={bankT('labels.allStatuses')}
      options={STATUS_OPTIONS}
    />,
  ];
  const extraFilters = [
    <DateInput
      key="receiptDate"
      label={bankT('labels.receiptDate')}
      value={filters.receiptDate || ''}
      onChange={(event) => handleChange('receiptDate', event.target.value)}
    />,
    <DateInput
      key="dueDate"
      label={bankT('labels.dueDate')}
      value={filters.dueDate || ''}
      onChange={(event) => handleChange('dueDate', event.target.value)}
    />,
  ];
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            {bankT('labels.cheques')}
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            {bankT('labels.allCheques', {
              value1: filteredCheques.length
                ? bankT('counts.cheques', { count: filteredCheques.length })
                : '',
            })}
          </p>
        </div>
        {bankId && (
          <button
            type="button"
            onClick={() => navigate(`/cheques-report?bankId=${bankId}`)}
            className="flex items-center gap-1.5 rounded-xl border border-primary/20 bg-primary/5 px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
          >
            <FileText size={16} />
            {bankT('labels.chequeReport')}
          </button>
        )}
      </div>

      <div className="mb-4">
        <FilterBar
          gridClassName="lg:grid-cols-4 xl:grid-cols-4!"
          primaryFilters={primaryFilters}
          extraFilters={extraFilters}
          onReset={handleReset}
          activeCount={activeFilterCount}
          extraCount={extraFilterCount}
        />
      </div>

      {/* Table */}
      <div className="mb-4 overflow-x-auto rounded-xl border border-gray-200">
        <table className="min-w-full border-collapse text-sm">
          <thead className="bg-primary/90 text-white">
            <tr>
              <th className="p-3 text-start font-semibold">
                {bankT('labels.chequeNumber')}
              </th>
              <th className="p-3 text-start font-semibold">
                {bankT('labels.chequeDate')}
              </th>
              <th className="p-3 text-start font-semibold">
                {bankT('labels.value')}
              </th>
              <th className="p-3 text-start font-semibold">
                {bankT('labels.customerSupplier')}
              </th>
              <th className="p-3 text-start font-semibold">
                {bankT('labels.transactionType')}
              </th>
              <th className="p-3 text-start font-semibold">
                {bankT('labels.receiptDate')}
              </th>
              <th className="p-3 text-start font-semibold">
                {bankT('labels.dueDate')}
              </th>
              <th className="p-3 text-start font-semibold">
                {bankT('labels.status')}
              </th>
              <th className="p-3 text-center font-semibold">
                {bankT('labels.actions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={9} className="p-10 text-center text-gray-400">
                  {bankT('labels.loadingCheques')}
                </td>
              </tr>
            ) : pagination.items.length > 0 ? (
              pagination.items.map((chq) => (
                <tr
                  key={chq.chequeID}
                  onClick={() => navigate(`/cheques/${chq.chequeID}`)}
                  className="cursor-pointer border-t border-gray-200 even:bg-gray-50/50 transition-colors hover:bg-gray-50"
                >
                  <td className="whitespace-nowrap p-3 font-medium text-primary">
                    {chq.chequeNumber}
                  </td>
                  <td className="whitespace-nowrap p-3">
                    {formatDate(chq.chequeDate)}
                  </td>
                  <td className="whitespace-nowrap p-3 font-medium">
                    {formatCurrency(chq.amount)}
                  </td>
                  <td className="whitespace-nowrap p-3">
                    {bankingName(chq, 'partyName') ||
                      bankingName(chq, 'customerName') ||
                      bankingName(chq, 'supplierName') ||
                      '-'}
                  </td>
                  <td className="whitespace-nowrap p-3">
                    <PrimaryBadge>
                      {bankingName(chq, 'transactionTypeName') ||
                        (Number(chq.transactionType ?? chq.type) === 1
                          ? bankT('labels.payment')
                          : bankT('labels.receipt'))}
                    </PrimaryBadge>
                  </td>
                  <td className="whitespace-nowrap p-3">
                    {formatDate(chq.receiptDate)}
                  </td>
                  <td className="whitespace-nowrap p-3">
                    {formatDate(chq.dueDate)}
                  </td>
                  <td className="whitespace-nowrap p-3">
                    <StatusBadge
                      statusKey={
                        chq.statusNameAr || chq.statusName || chq.status
                      }
                    >
                      {bankingName(chq, 'statusName') || chq.status}
                    </StatusBadge>
                  </td>
                  <td className="p-3">
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={() => navigate(`/cheques/${chq.chequeID}`)}
                        className="text-gray-500 hover:text-blue-800"
                        title={bankT('labels.open')}
                      >
                        <Eye size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={9} className="p-6 text-center text-gray-400">
                  {bankT('labels.noMatchingCheques')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pagination.totalPages > 1 ? (
        <Pagination
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          pageSize={pagination.pageSize}
          onPageChange={(page) => setPageNumber(page)}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPageNumber(1);
          }}
        />
      ) : null}
    </section>
  );
};
export default BankChequesPanel;
