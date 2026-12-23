import { useEffect, useId, useMemo, useSyncExternalStore } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import Table from '../../../../../shared/ui/report-table';
import {
  formatCurrency,
  formatDate,
} from '../../../../../shared/utils/report-formatters';
import { groupByAccount } from '../utils/group-by-account';
import { getGeneralLedger } from '../api/general-ledger.api';
import { getGeneralLedgerEntries } from '../utils/general-ledger-filters.utils';
import { createLedgerEntryLoader } from '../utils/ledger-entry-loader';
import { getErrorMessage } from '../../../../../shared/lib/toast';

const GeneralLedgerTable = ({ data, loading, response, queryParams }) => {
  const detailsId = useId();
  const grouped = useMemo(() => groupByAccount(data ?? []), [data]);
  const loader = useMemo(
    () =>
      createLedgerEntryLoader({
        groups: grouped,
        response,
        scopedAccountId: queryParams?.accountId,
        loadPage: (accountId, pageNumber, pageSize, signal) =>
          getGeneralLedger(
            { ...queryParams, accountId, pageNumber, pageSize },
            signal
          ),
        readEntries: (result, accountID) =>
          getGeneralLedgerEntries(result, { accountID }),
      }),
    [grouped, response, queryParams]
  );
  const { accounts } = useSyncExternalStore(
    loader.subscribe,
    loader.getSnapshot,
    loader.getSnapshot
  );
  useEffect(() => {
    loader.resume();
    return () => loader.pause();
  }, [loader]);
  const openAccounts = Object.values(accounts).filter(
    (account) => account.expanded
  );
  const pendingAccounts = openAccounts.filter(
    (account) => !account.complete && !account.error
  );
  const toggleAccount = (id) =>
    accounts[id]?.expanded ? loader.collapse(id) : loader.expand(id);
  const columns = [
    {
      header: 'التاريخ',
      key: 'entryDate',
      type: 'custom',
      render: (row) => (
        <span className="text-gray-700">{formatDate(row.entryDate)}</span>
      ),
    },
    {
      header: 'مدين',
      key: 'debitAmount',
      type: 'custom',
      render: (row) => (
        <span className="font-semibold text-emerald-700" dir="ltr">
          {formatCurrency(row.debitAmount)}
        </span>
      ),
    },
    {
      header: 'دائن',
      key: 'creditAmount',
      type: 'custom',
      render: (row) => (
        <span className="font-semibold text-red-700" dir="ltr">
          {formatCurrency(row.creditAmount)}
        </span>
      ),
    },
    {
      header: 'الرصيد',
      key: 'runningBalance',
      type: 'custom',
      render: (row) => {
        const balance = Number(row.runningBalance) || 0;
        return (
          <span
            dir="ltr"
            className={`font-bold ${
              balance >= 0 ? 'text-main' : 'text-red-700'
            }`}
          >
            {formatCurrency(balance)}
          </span>
        );
      },
    },
    {
      header: 'الوصف',
      key: 'descriptionAr',
      type: 'custom',
      render: (row) => (
        <span className="text-gray-800">
          {row.descriptionAr || row.descriptionEn || '-'}
        </span>
      ),
    },
    {
      header: 'مركز التكلفة',
      key: 'costCenterNameAr',
      type: 'custom',
      render: (row) =>
        [row.costCenterCode, row.costCenterNameAr]
          .filter(Boolean)
          .join(' - ') || '-',
    },
    {
      header: 'العميل / المورد',
      key: 'partyName',
      type: 'custom',
      render: (row) => row.customerNameAr || row.supplierNameAr || '-',
    },
    { header: 'رقم المرجع', key: 'referenceNumber' },
    { header: 'الفترة المالية', key: 'financialPeriodNameAr' },
    { header: 'نوع المصدر', key: 'sourceType' },
    {
      header: 'رقم القيد',
      key: 'journalEntryNumber',
      type: 'custom',
      render: (row) =>
        row.journalEntryID ? (
          <Link
            to={`/entries/${row.journalEntryID}`}
            target="_blank"
            rel="noopener noreferrer"
            title="عرض تفاصيل القيد"
            className="font-mono font-semibold text-primary hover:underline"
          >
            {row.journalEntryNumber || `قيد ${row.journalEntryID}`}
          </Link>
        ) : (
          <span className="font-mono text-gray-600">
            {row.journalEntryNumber || '-'}
          </span>
        ),
    },
  ];

  if (!data || data.length === 0) {
    return (
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white [&_td]:whitespace-nowrap [&_td]:px-5 [&_td]:py-4 [&_th]:whitespace-nowrap [&_th]:px-5 [&_th]:py-4">
        <Table columns={columns} data={[]} loading={loading} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div
        className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-4"
        aria-label="عرض قيود الحسابات"
      >
        <button
          type="button"
          disabled={loading}
          onClick={() => loader.expandAll()}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
        >
          عرض كل القيود
        </button>
        {openAccounts.length > 0 && (
          <button
            type="button"
            onClick={() => loader.collapseAll()}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm"
          >
            طي الكل
          </button>
        )}
        {pendingAccounts.length > 0 && (
          <p role="status" aria-live="polite" className="text-sm text-gray-500">
            جارٍ تحميل القيود… اكتمل{' '}
            {openAccounts.length -
              pendingAccounts.length -
              openAccounts.filter((account) => account.error).length}{' '}
            من {openAccounts.length} حساب
          </p>
        )}
      </div>
      {Object.entries(grouped).map(([accountId, entries]) => {
        const totalDebit = entries.reduce(
          (sum, item) => sum + (Number(item.debitAmount) || 0),
          0
        );

        const totalCredit = entries.reduce(
          (sum, item) => sum + (Number(item.creditAmount) || 0),
          0
        );

        const firstEntry = entries[0];
        const lastEntry = entries[entries.length - 1];
        const balance = Number(lastEntry.runningBalance) || 0;
        const account = accounts[accountId];
        const isExpanded = account?.expanded ?? false;
        const loadedEntries = account?.entries ?? entries;
        const accountName =
          firstEntry.accountNameAr ||
          firstEntry.accountNameEn ||
          `حساب رقم: ${accountId}`;
        const accountDetailsId = `${detailsId}-${accountId}`;

        return (
          <section
            key={accountId}
            className="overflow-hidden rounded-2xl border border-primary/20 border-t-3 border-t-primary/90 bg-white "
          >
            <div className="flex flex-col gap-4 bg-primary/5 p-4 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
              <h2 className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => toggleAccount(accountId)}
                  aria-expanded={isExpanded}
                  aria-controls={accountDetailsId}
                  className="flex w-full items-center justify-between gap-4 rounded-lg text-start outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4"
                >
                  <span className="flex min-w-0 items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <ChevronRight
                        aria-hidden="true"
                        size={20}
                        className={`transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
                      />
                    </span>
                    <span className="min-w-0 space-y-1">
                      <span className="block text-lg font-bold text-gray-900 sm:text-xl">
                        {accountName}
                      </span>
                      <span className="flex flex-wrap items-center gap-2 text-xs font-medium text-gray-600">
                        <span>الحساب</span>
                        {firstEntry.accountCode ? (
                          <span
                            dir="ltr"
                            className="rounded-md border border-primary/15 bg-white px-2 py-1 font-mono text-primary"
                          >
                            {firstEntry.accountCode}
                          </span>
                        ) : null}
                        <span className="rounded-full bg-white/80 px-2.5 py-1">
                          عدد القيود: {account?.total ?? loadedEntries.length}
                          {account?.total == null && !account?.complete
                            ? ' (المحمّل)'
                            : ''}
                        </span>
                      </span>
                    </span>
                  </span>
                </button>
              </h2>

              <button
                type="button"
                onClick={() => toggleAccount(accountId)}
                aria-expanded={isExpanded}
                aria-controls={accountDetailsId}
                className="shrink-0 rounded-lg border border-primary/20 bg-white px-3 py-2 text-sm font-semibold text-primary"
              >
                {isExpanded ? 'طي قيود الحساب' : 'عرض كل قيود الحساب'}
              </button>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:shrink-0">
                <div className="rounded-lg border border-emerald-100 bg-white/90 px-3 py-2">
                  <p className="text-xs font-medium text-gray-500">
                    إجمالي مدين
                  </p>
                  <p
                    className="mt-1 text-sm font-bold text-emerald-700"
                    dir="ltr"
                  >
                    {formatCurrency(totalDebit)}
                  </p>
                </div>
                <div className="rounded-lg border border-red-100 bg-white/90 px-3 py-2">
                  <p className="text-xs font-medium text-gray-500">
                    إجمالي دائن
                  </p>
                  <p className="mt-1 text-sm font-bold text-red-700" dir="ltr">
                    {formatCurrency(totalCredit)}
                  </p>
                </div>
                <div className="rounded-lg border border-primary/20 bg-white px-3 py-2">
                  <p className="text-xs font-medium text-gray-500">الرصيد</p>
                  <p
                    dir="ltr"
                    className={`mt-1 text-sm font-bold ${
                      balance >= 0 ? 'text-main' : 'text-red-700'
                    }`}
                  >
                    {formatCurrency(balance)}
                  </p>
                </div>
              </div>
            </div>

            <div
              id={accountDetailsId}
              hidden={!isExpanded}
              className="border-t border-primary/15 p-3 sm:p-5 [&_td]:whitespace-nowrap [&_td]:px-5 [&_td]:py-4 [&_th]:whitespace-nowrap [&_th]:px-5 [&_th]:py-4"
            >
              {isExpanded && !account?.complete && !account?.error && (
                <p
                  role="status"
                  className="mb-3 flex items-center gap-2 text-xs text-gray-500"
                >
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 animate-spin rounded-full border-2 border-primary border-t-transparent"
                  />
                  جارٍ تحميل القيود… تم تحميل {loadedEntries.length} قيد{' '}
                  {account?.total != null ? 'من ' + account.total : ''}
                </p>
              )}
              {isExpanded && account?.error && (
                <p role="alert" className="mb-3 text-sm text-red-700">
                  {getErrorMessage(
                    account.error,
                    'تعذر تحميل بقية قيود الحساب'
                  )}{' '}
                  <button
                    type="button"
                    onClick={() => loader.retry(accountId)}
                    className="underline"
                  >
                    إعادة المحاولة
                  </button>
                </p>
              )}
              {isExpanded && (
                <Table
                  columns={columns}
                  data={loadedEntries}
                  loading={loading}
                  footer={(visibleColumns) => (
                    <tr className="border-t-2 border-gray-200">
                      {visibleColumns.map((column, index) => {
                        if (
                          column.key === 'debitAmount' ||
                          column.key === 'creditAmount'
                        ) {
                          const isDebit = column.key === 'debitAmount';
                          return (
                            <td
                              key={column.key}
                              className={`p-3 font-bold ${isDebit ? 'text-emerald-700' : 'text-red-700'}`}
                              dir="ltr"
                            >
                              {formatCurrency(
                                isDebit ? totalDebit : totalCredit
                              )}
                            </td>
                          );
                        }
                        return (
                          <td
                            key={column.key}
                            className="p-3 text-left font-bold text-gray-900"
                          >
                            {index === 0 ? 'الإجمالي' : null}
                          </td>
                        );
                      })}
                    </tr>
                  )}
                />
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
};

export default GeneralLedgerTable;
