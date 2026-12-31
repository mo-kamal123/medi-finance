import { bankingT, bankingName, bankingLabel } from '../../banking-i18n.js';
import { useTranslation as useBankingTranslation } from 'react-i18next';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ExternalLink,
  FileText,
  Search,
} from 'lucide-react';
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
import {
  useBankAccounts,
  useBankTransactions,
  useBankTransactionFilterOptions,
} from '../hooks/banks.queries';
const EMPTY_FILTERS = {
  searchTerm: '',
  bankAccountId: '',
  transactionType: '',
  direction: '',
  status: '',
  sourceType: '',
  fromDate: '',
  toDate: '',
  minAmount: '',
  maxAmount: '',
};
const STATUS_STYLES = {
  Draft: 'bg-gray-100 text-gray-700',
  Posted: 'bg-emerald-100 text-emerald-700',
  Reconciled: 'bg-sky-100 text-sky-700',
  Cancelled: 'bg-red-100 text-red-700',
};
const STATUS_LABELS = {
  get Draft() {
    return bankingT('banking:labels.draft');
  },
  get Posted() {
    return bankingT('banking:labels.approved');
  },
  get Reconciled() {
    return bankingT('banking:labels.reconciled');
  },
  get Cancelled() {
    return bankingT('banking:labels.cancelled');
  },
};
const ADVANCED_KEYS = [
  'bankAccountId',
  'transactionType',
  'direction',
  'status',
  'sourceType',
  'fromDate',
  'toDate',
  'minAmount',
  'maxAmount',
];
const buildParams = (filters, searchTerm, pageNumber, pageSize) => {
  const params = {
    bankId: filters.bankId,
    pageNumber,
    pageSize,
  };
  Object.entries({
    ...filters,
    searchTerm,
  }).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined) {
      params[key] = value;
    }
  });
  return params;
};
const toOptions = (list = []) =>
  (Array.isArray(list) ? list : []).map((item) => ({
    value: String(item.id),
    get label() {
      return bankingLabel(bankingName(item));
    },
  }));
const BankTransactionsPanel = ({ bankId }) => {
  const { t: bankT } = useBankingTranslation('banking');
  const navigate = useNavigate();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const debouncedSearch = useDebounce(filters.searchTerm, 500);
  const { data: accountsRes = [] } = useBankAccounts(bankId);
  const { data: types } = useBankTransactionFilterOptions('transaction-types');
  const { data: statuses } = useBankTransactionFilterOptions('statuses');
  const { data: sourceTypes } = useBankTransactionFilterOptions('source-types');
  const accountOptions = (Array.isArray(accountsRes) ? accountsRes : []).map(
    (account) => ({
      value: String(account.bankAccountID || account.id),
      label:
        account.accountNumberWithBranch ||
        account.accountNumber ||
        bankingName(account, 'accountName') ||
        String(account.bankAccountID || account.id),
    })
  );
  const activeFilterCount = useMemo(
    () => Object.values(filters).filter((v) => v !== '').length,
    [filters]
  );
  const extraFilterCount = useMemo(
    () => ADVANCED_KEYS.filter((k) => filters[k] !== '').length,
    [filters]
  );
  const queryParams = useMemo(
    () =>
      buildParams(
        {
          ...filters,
          bankId,
        },
        debouncedSearch.trim(),
        pageNumber,
        pageSize
      ),
    [filters, bankId, debouncedSearch, pageNumber, pageSize]
  );
  const {
    data: response,
    isLoading,
    isFetching,
  } = useBankTransactions(queryParams);
  const transactions = response?.items ?? [];
  const totalCount = response?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const handleChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      pageNumber: 1,
    }));
  };
  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    setPageNumber(1);
  };
  const primaryFilters = [
    <FormInput
      key="search"
      label={bankT('labels.search')}
      icon={Search}
      value={filters.searchTerm}
      onChange={(event) => handleChange('searchTerm', event.target.value)}
      placeholder={bankT(
        'labels.searchByTransactionNumberDescriptionOrReference'
      )}
      autoFocus
    />,
    <SearchableSelect
      key="bankAccountId"
      label={bankT('labels.bankAccount')}
      value={filters.bankAccountId || ''}
      onChange={(event) => handleChange('bankAccountId', event.target.value)}
      options={accountOptions}
      placeholder={bankT('labels.allAccounts')}
    />,
    <SearchableSelect
      key="transactionType"
      label={bankT('labels.transactionType')}
      value={filters.transactionType || ''}
      onChange={(event) => handleChange('transactionType', event.target.value)}
      options={toOptions(types)}
      placeholder={bankT('labels.allTypes')}
    />,
    <SearchableSelect
      key="direction"
      label={bankT('labels.direction')}
      value={filters.direction || ''}
      onChange={(event) => handleChange('direction', event.target.value)}
      options={[
        {
          value: 'In',
          label: bankT('labels.incoming'),
        },
        {
          value: 'Out',
          label: bankT('labels.outgoing'),
        },
      ]}
      placeholder={bankT('labels.all')}
    />,
  ];
  const extraFilters = [
    <SearchableSelect
      key="status"
      label={bankT('labels.status')}
      value={filters.status || ''}
      onChange={(event) => handleChange('status', event.target.value)}
      options={toOptions(statuses)}
      placeholder={bankT('labels.allStatuses')}
    />,
    <SearchableSelect
      key="sourceType"
      label={bankT('labels.source')}
      value={filters.sourceType || ''}
      onChange={(event) => handleChange('sourceType', event.target.value)}
      options={toOptions(sourceTypes)}
      placeholder={bankT('labels.allSources')}
    />,
    <DateInput
      key="fromDate"
      label={bankT('labels.fromDate')}
      value={filters.fromDate || ''}
      onChange={(event) => handleChange('fromDate', event.target.value)}
    />,
    <DateInput
      key="toDate"
      label={bankT('labels.toDate')}
      value={filters.toDate || ''}
      onChange={(event) => handleChange('toDate', event.target.value)}
    />,
  ];
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            {bankT('labels.bankTransactions')}
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            {bankT('labels.bankTransactionHistory', {
              value1: totalCount
                ? bankT('counts.transactions', { count: totalCount })
                : '',
            })}
          </p>
        </div>
        {bankId && (
          <button
            type="button"
            onClick={() => navigate(`/bank-transactions?bankId=${bankId}`)}
            className="flex items-center gap-1.5 rounded-xl border border-primary/20 bg-primary/5 px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
          >
            <FileText size={16} />
            {bankT('labels.transactionReport')}
          </button>
        )}
      </div>

      <div className="mb-4">
        <FilterBar
          primaryFilters={primaryFilters}
          extraFilters={extraFilters}
          onReset={handleReset}
          activeCount={activeFilterCount}
          extraCount={extraFilterCount}
        />
      </div>

      {/* Table */}
      <div className="relative mb-4 overflow-x-auto rounded-xl border border-gray-200">
        {isFetching && !isLoading ? (
          <div className="absolute inset-x-0 top-0 h-0.5 animate-pulse bg-primary/60" />
        ) : null}
        <table className="min-w-full border-collapse text-sm">
          <thead className="bg-primary/90 text-white">
            <tr>
              <th className="whitespace-nowrap p-3 text-start font-semibold">
                {bankT('labels.transactionNumber')}
              </th>
              <th className="whitespace-nowrap p-3 text-start font-semibold">
                {bankT('labels.date')}
              </th>
              <th className="whitespace-nowrap p-3 text-start font-semibold">
                {bankT('labels.bankAccount')}
              </th>
              <th className="whitespace-nowrap p-3 text-start font-semibold">
                {bankT('labels.type')}
              </th>
              <th className="whitespace-nowrap p-3 text-start font-semibold">
                {bankT('labels.amount')}
              </th>
              <th className="whitespace-nowrap p-3 text-start font-semibold">
                {bankT('labels.reference')}
              </th>
              <th className="whitespace-nowrap p-3 text-start font-semibold">
                {bankT('labels.source')}
              </th>
              <th className="whitespace-nowrap p-3 text-start font-semibold">
                {bankT('labels.status')}
              </th>
              <th className="whitespace-nowrap p-3 text-start font-semibold">
                {bankT('labels.journalEntry')}
              </th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={10} className="p-10 text-center text-gray-400">
                  {bankT('labels.loadingTransactions')}
                </td>
              </tr>
            ) : transactions.length === 0 ? (
              <tr>
                <td colSpan={10} className="p-10 text-center text-gray-400">
                  {bankT('labels.noMatchingTransactions')}
                </td>
              </tr>
            ) : (
              transactions.map((tx) => {
                const isOut =
                  tx.direction === 'Out' ||
                  Number(tx.localAmount ?? tx.amount) < 0;
                return (
                  <tr
                    key={tx.transactionID}
                    className={`border-t border-gray-200 even:bg-gray-50/50 ${isFetching ? 'opacity-60' : ''}`}
                  >
                    <td className="whitespace-nowrap p-3 font-medium text-primary">
                      {tx.transactionNumber}
                    </td>
                    <td className="whitespace-nowrap p-3">
                      {formatDate(tx.transactionDate)}
                    </td>
                    <td className="whitespace-nowrap p-3">
                      {tx.bankAccountName}
                    </td>
                    <td className="whitespace-nowrap p-3">
                      {bankingLabel(
                        bankingName(tx, 'transactionTypeName') ||
                          tx.transactionType
                      )}
                    </td>
                    <td className="whitespace-nowrap p-3">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${isOut ? 'text-red-600' : 'text-emerald-600'}`}
                      >
                        {isOut ? (
                          <ArrowUpRight size={14} />
                        ) : (
                          <ArrowDownLeft size={14} />
                        )}
                        {formatCurrency(
                          Math.abs(Number(tx.localAmount ?? tx.amount))
                        )}
                      </span>
                    </td>

                    <td className="whitespace-nowrap p-3">
                      {tx.referenceNumber || '-'}
                    </td>
                    <td className="whitespace-nowrap p-3">
                      {tx.sourceTypeName || tx.sourceType || '-'}
                    </td>
                    <td className="whitespace-nowrap p-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLES[tx.status] || 'bg-gray-100 text-gray-700'}`}
                      >
                        {STATUS_LABELS[tx.status] || tx.statusName || tx.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap p-3">
                      {(() => {
                        const entryId = tx.journalEntryID ?? tx.journalEntryId;
                        if (!tx.journalEntryNumber && !entryId) return '-';
                        return (
                          <span
                            className="inline-flex items-center gap-2"
                            dir="ltr"
                          >
                            {entryId ? (
                              <button
                                type="button"
                                onClick={() => navigate(`/entries/${entryId}`)}
                                title={bankT('labels.viewEntryDetails')}
                                className="text-main inline-flex cursor-pointer font-semibold justify-center items-center gap-2"
                              >
                                <ExternalLink size={15} />
                                {tx.journalEntryNumber ||
                                  bankT('labels.entry', {
                                    value1: entryId,
                                  })}
                              </button>
                            ) : null}
                          </span>
                        );
                      })()}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalCount > 10 ? (
        <Pagination
          currentPage={pageNumber}
          totalPages={totalPages}
          pageSize={pageSize}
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
export default BankTransactionsPanel;
