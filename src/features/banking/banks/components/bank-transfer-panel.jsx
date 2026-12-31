import { bankingT, bankingName } from '../../banking-i18n.js';
import { useTranslation as useBankingTranslation } from 'react-i18next';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeftRight, ExternalLink, FileText, Search } from 'lucide-react';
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
import { useBankAccounts, useBankTransfers } from '../hooks/banks.queries';
import TransferDetailsModal from './transfer-details-modal';
import BankTransferModal from './bank-transfer-modal';
const EMPTY_FILTERS = {
  searchTerm: '',
  bankAccountId: '',
  status: '',
  transferType: '',
  fromDate: '',
  toDate: '',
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
const TRANSFER_TYPE_STYLES = {
  Internal: 'bg-sky-100 text-sky-700',
  External: 'bg-violet-100 text-violet-700',
};
const TRANSFER_TYPE_LABELS = {
  get Internal() {
    return bankingT('banking:labels.internalTransfer');
  },
  get External() {
    return bankingT('banking:labels.externalTransfer');
  },
};
const getStatusBadge = (status, statusName) => (
  <span
    className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLES[status] || 'bg-gray-100 text-gray-700'}`}
  >
    {STATUS_LABELS[status] || statusName || status || '-'}
  </span>
);
const getTypeBadge = (type, typeName) => (
  <span
    className={`rounded-full px-2.5 py-1 text-xs font-medium ${TRANSFER_TYPE_STYLES[type] || 'bg-gray-100 text-gray-700'}`}
  >
    {TRANSFER_TYPE_LABELS[type] || typeName || type || '-'}
  </span>
);
const formatTransferSide = (bankName, accountName, fallback) =>
  [bankName, accountName].filter(Boolean).join(' - ') || fallback || '-';
const buildParams = (bankId, filters, searchTerm, pageNumber, pageSize) => {
  const params = {
    bankId,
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
const BankTransferPanel = ({ bankId }) => {
  const { t: bankT } = useBankingTranslation('banking');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const openParam = searchParams.get('open');
  const [selectedTransferId, setSelectedTransferId] = useState(
    openParam || null
  );
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [transferOpen, setTransferOpen] = useState(false);
  const debouncedSearch = useDebounce(filters.searchTerm, 500);
  const { data: accountsRes = [] } = useBankAccounts(bankId);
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
  const queryParams = useMemo(
    () =>
      buildParams(
        bankId,
        filters,
        debouncedSearch.trim(),
        pageNumber,
        pageSize
      ),
    [bankId, filters, debouncedSearch, pageNumber, pageSize]
  );
  const {
    data: response,
    isLoading,
    isFetching,
  } = useBankTransfers(queryParams);
  const transfers = response?.items ?? [];
  const totalCount = response?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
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
  const primaryFilters = [
    <FormInput
      key="search"
      label={bankT('labels.search')}
      icon={Search}
      value={filters.searchTerm}
      onChange={(event) => handleChange('searchTerm', event.target.value)}
      placeholder={bankT('labels.searchByTransferNumberOrParty')}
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
      key="transferType"
      label={bankT('labels.transferType')}
      value={filters.transferType || ''}
      onChange={(event) => handleChange('transferType', event.target.value)}
      options={[
        {
          value: 'Internal',
          label: bankT('labels.internalTransfer'),
        },
        {
          value: 'External',
          label: bankT('labels.externalTransfer'),
        },
      ]}
      placeholder={bankT('labels.allTypes')}
    />,
    <SearchableSelect
      key="status"
      label={bankT('labels.status')}
      value={filters.status || ''}
      onChange={(event) => handleChange('status', event.target.value)}
      options={[
        {
          value: 'Draft',
          label: bankT('labels.draft'),
        },
        {
          value: 'Posted',
          label: bankT('labels.approved'),
        },
        {
          value: 'Reconciled',
          label: bankT('labels.reconciled'),
        },
        {
          value: 'Cancelled',
          label: bankT('labels.cancelled'),
        },
      ]}
      placeholder={bankT('labels.allStatuses')}
    />,
  ];
  const extraFilters = [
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
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            {bankT('labels.bankTransfers')}
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            {bankT('labels.bankTransferHistory', {
              value1: totalCount
                ? bankT('counts.transfers', { count: totalCount })
                : '',
            })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {bankId && (
            <button
              type="button"
              onClick={() => navigate(`/bank-transfers?bankId=${bankId}`)}
              className="flex items-center gap-1.5 rounded-xl border border-primary/20 bg-primary/5 px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
            >
              <FileText size={16} />
              {bankT('labels.transferReport')}
            </button>
          )}
          <button
            type="button"
            onClick={() => setTransferOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90"
          >
            <ArrowLeftRight size={16} />
            {bankT('labels.transfer')}
          </button>
        </div>
      </div>

      <div className="mb-4">
        <FilterBar
          primaryFilters={primaryFilters}
          extraFilters={extraFilters}
          onReset={handleReset}
          activeCount={activeFilterCount}
        />
      </div>

      <div className="relative mb-4 overflow-x-auto rounded-xl border border-gray-200">
        {isFetching && !isLoading ? (
          <div className="absolute inset-x-0 top-0 h-0.5 animate-pulse bg-primary/60" />
        ) : null}
        <table className="min-w-full border-collapse text-sm">
          <thead className="bg-primary/90 text-white">
            <tr>
              <th className="whitespace-nowrap p-3 text-start font-semibold">
                {bankT('labels.transferNumber')}
              </th>
              <th className="whitespace-nowrap p-3 text-start font-semibold">
                {bankT('labels.type')}
              </th>
              <th className="whitespace-nowrap p-3 text-start font-semibold">
                {bankT('labels.from')}
              </th>
              <th className="whitespace-nowrap p-3 text-start font-semibold">
                {bankT('labels.to')}
              </th>
              <th className="whitespace-nowrap p-3 text-start font-semibold">
                {bankT('labels.date')}
              </th>
              <th className="whitespace-nowrap p-3 text-start font-semibold">
                {bankT('labels.amount')}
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
                <td colSpan={9} className="p-10 text-center text-gray-400">
                  {bankT('labels.loadingTransfers')}
                </td>
              </tr>
            ) : transfers.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-10 text-center text-gray-400">
                  {bankT('labels.noMatchingTransfers')}
                </td>
              </tr>
            ) : (
              transfers.map((tr) => (
                <tr
                  key={tr.bankTransferID}
                  onClick={() =>
                    setSelectedTransferId(String(tr.bankTransferID))
                  }
                  className={`cursor-pointer border-t border-gray-200 even:bg-gray-50/50 transition-colors hover:bg-gray-50 ${isFetching ? 'opacity-60' : ''}`}
                >
                  <td className="whitespace-nowrap p-3 font-medium text-primary">
                    {tr.transferNumber}
                  </td>
                  <td className="whitespace-nowrap p-3">
                    {getTypeBadge(tr.transferType, tr.transferTypeName)}
                  </td>
                  <td className="whitespace-nowrap p-3">
                    {formatTransferSide(
                      bankingName(tr, 'fromBankName'),
                      tr.fromBankAccountName || tr.bankAccountName
                    )}
                  </td>
                  <td className="whitespace-nowrap p-3">
                    {formatTransferSide(
                      bankingName(tr, 'toBankName'),
                      tr.toBankAccountName,
                      tr.partyName
                    )}
                  </td>
                  <td className="whitespace-nowrap p-3">
                    {formatDate(tr.transferDate)}
                  </td>

                  <td className="whitespace-nowrap p-3">
                    <span className="font-semibold text-primary" dir="ltr">
                      {formatCurrency(tr.localAmount ?? tr.amount)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap p-3">
                    {getStatusBadge(tr.status, tr.statusName)}
                  </td>
                  <td className="whitespace-nowrap p-3 z-100">
                    {tr.journalEntryID ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/entries/${tr.journalEntryID}`);
                        }}
                        title={bankT('labels.viewEntryDetails')}
                        className="text-main inline-flex cursor-pointer font-semibold justify-center items-center gap-2"
                      >
                        {tr.journalEntryNumber ||
                          bankT('labels.entry', {
                            value1: tr.journalEntryID,
                          })}
                        <ExternalLink size={15} />
                      </button>
                    ) : (
                      '-'
                    )}
                  </td>
                </tr>
              ))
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

      <TransferDetailsModal
        open={Boolean(selectedTransferId)}
        transferId={selectedTransferId}
        onClose={() => setSelectedTransferId(null)}
      />

      <BankTransferModal
        bankId={bankId}
        isOpen={transferOpen}
        onClose={() => setTransferOpen(false)}
        onSuccess={(transferId) => {
          if (transferId) setSelectedTransferId(String(transferId));
        }}
      />
    </section>
  );
};
export default BankTransferPanel;
