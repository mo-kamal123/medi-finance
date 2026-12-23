import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import Table from '../../../../../shared/ui/table';
import {
  formatCurrency,
  formatDate,
} from '../../../../../shared/utils/report-formatters';
import { arabicReportValue } from '../../../../../shared/utils/report-presentation';
import {
  normalizeReportRecord,
  reportEntries,
  reportLabel,
} from '../../../general-accounts/report-data';
import { groupByAccount } from '../utils/group-by-account';
import { getGeneralLedger } from '../api/general-ledger.api';
import { getGeneralLedgerEntries } from '../utils/general-ledger-filters.utils';
import { createLedgerEntryLoader } from '../utils/ledger-entry-loader';
import { getErrorMessage } from '../../../../../shared/lib/toast';

const GeneralLedgerTable = ({ data, loading, response, queryParams }) => {
  const grouped = useMemo(() => groupByAccount(data ?? []), [data]);
  const isBalances = queryParams?.viewMode === 'Balances';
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
    loader.expandAll();
    return () => loader.pause();
  }, [loader]);

  const pendingAccounts = Object.values(accounts).filter(
    (account) => !account.complete && !account.error
  );
  const failedAccounts = Object.entries(accounts).filter(
    ([, account]) => account.error
  );
  const complete = Object.values(accounts).every((account) => account.complete);
  const accountEntries = Object.fromEntries(
    Object.entries(grouped).map(([id, original]) => [
      id,
      (accounts[id]?.entries ?? original).map((entry) => ({
        ...entry,
        accountCode: entry.accountCode ?? original[0]?.accountCode,
        accountNameAr: entry.accountNameAr || original[0]?.accountNameAr,
        accountNameEn: entry.accountNameEn || original[0]?.accountNameEn,
      })),
    ])
  );
  const movements = Object.values(accountEntries).flat();
  const rows = Object.entries(grouped).flatMap(([id, original]) => {
    const entries = accountEntries[id];
    if (isBalances) return entries;
    return [
      ...entries,
      {
        accountID: id,
        accountCode: original[0]?.accountCode,
        accountNameAr:
          original[0]?.accountNameAr ||
          original[0]?.accountNameEn ||
          `حساب ${id}`,
        isAccountTotal: true,
        complete: accounts[id]?.complete,
        debitAmount: entries.reduce(
          (sum, entry) => sum + (Number(entry.debitAmount) || 0),
          0
        ),
        creditAmount: entries.reduce(
          (sum, entry) => sum + (Number(entry.creditAmount) || 0),
          0
        ),
        runningBalance: entries.at(-1)?.runningBalance,
      },
    ];
  });
  const totalDebit = movements.reduce(
    (sum, row) => sum + (Number(row.debitAmount) || 0),
    0
  );
  const totalCredit = movements.reduce(
    (sum, row) => sum + (Number(row.creditAmount) || 0),
    0
  );
  const columns = [
    {
      header: 'كود الحساب',
      key: 'accountCode',
      type: 'custom',
      render: (row) => row.accountCode || row.accountID || '-',
    },
    {
      header: 'اسم الحساب',
      key: 'accountNameAr',
      type: 'custom',
      render: (row) => (
        <span
          className={
            row.isAccountTotal
              ? 'font-bold text-gray-900'
              : 'font-medium text-gray-800'
          }
        >
          {row.accountNameAr || row.accountNameEn || '-'}
          {row.isAccountTotal
            ? row.complete
              ? ' — إجمالي الحساب'
              : ' — إجمالي الحساب (المحمّل)'
            : ''}
        </span>
      ),
    },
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
    {
      header: 'العملة',
      key: 'currencyCode',
      type: 'custom',
      render: (row) => row.currencyCode || row.currencyNameAr || '-',
    },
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

  const normalizedBalances = isBalances
    ? movements.map(normalizeReportRecord)
    : [];
  const balanceColumns = [
    ...new Set(
      normalizedBalances.flatMap((row) =>
        reportEntries(row).map(([key]) => key)
      )
    ),
  ]
    .filter(
      (key) =>
        !normalizedBalances.some(
          (row) => row[key] != null && typeof row[key] === 'object'
        )
    )
    .map((key) => ({
      key,
      header: reportLabel(key),
      type: 'custom',
      render: (row) =>
        arabicReportValue(
          typeof row[key] === 'number' &&
            /debit|credit|balance|amount/i.test(key)
            ? formatCurrency(row[key])
            : row[key],
          key
        ),
    }));
  const shownColumns = columns.map((column) => ({
    ...column,
    type: 'custom',
    render: (row) => {
      if (
        row.isAccountTotal &&
        ![
          'accountCode',
          'accountNameAr',
          'debitAmount',
          'creditAmount',
          'runningBalance',
        ].includes(column.key)
      )
        return '—';
      return column.type === 'custom'
        ? column.render(row)
        : arabicReportValue(row[column.key], column.key);
    },
  }));

  return (
    <div className="space-y-2">
      {pendingAccounts.length > 0 && !loading && (
        <p role="status" aria-live="polite" className="text-sm text-gray-500">
          جارٍ تحميل بقية البيانات… عدد الحركات المحمّلة: {movements.length}
        </p>
      )}
      {failedAccounts.map(([id, account]) => (
        <p key={id} role="alert" className="text-sm text-red-700">
          {grouped[id]?.[0]?.accountNameAr || `حساب ${id}`}:{' '}
          {getErrorMessage(account.error, 'تعذر تحميل بقية قيود الحساب')}{' '}
          <button
            type="button"
            onClick={() => loader.retry(id)}
            className="underline"
          >
            إعادة المحاولة
          </button>
        </p>
      ))}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white [&_td]:whitespace-nowrap [&_td]:px-3 [&_td]:py-2 [&_th]:whitespace-nowrap [&_th]:px-3 [&_th]:py-2">
        <Table
          columns={
            isBalances && balanceColumns.length ? balanceColumns : shownColumns
          }
          data={isBalances ? normalizedBalances : rows}
          loading={loading}
          showColumnPicker={false}
          footer={
            !isBalances && movements.length > 0
              ? (visibleColumns) => (
                  <tr className="border-t-2 border-gray-200">
                    {visibleColumns.map((column, index) => (
                      <td
                        key={column.key}
                        className="p-3 font-bold"
                        dir={
                          ['debitAmount', 'creditAmount'].includes(column.key)
                            ? 'ltr'
                            : undefined
                        }
                      >
                        {index === 0
                          ? complete
                            ? 'الإجمالي'
                            : 'إجمالي المحمّل'
                          : column.key === 'debitAmount'
                            ? formatCurrency(totalDebit)
                            : column.key === 'creditAmount'
                              ? formatCurrency(totalCredit)
                              : null}
                      </td>
                    ))}
                  </tr>
                )
              : undefined
          }
        />
      </div>
    </div>
  );
};

export default GeneralLedgerTable;
