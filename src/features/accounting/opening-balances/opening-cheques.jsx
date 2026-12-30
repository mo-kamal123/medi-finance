import { useTranslation } from 'react-i18next';
import { accountingName } from '../accounting-i18n.js';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Table from '../../../shared/ui/table';
import { formatDate } from '../../../shared/utils/formatters';
import { getOutstandingCheques } from '../../reports/banking/outstanding-cheques/api/outstanding-cheques.api';
import { rowsOf, unwrap } from './opening-balances.utils';
import { Amount, QueryState } from './opening-balance-ui';
const OpeningCheques = ({ date }) => {
  const { t } = useTranslation('accounting');
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['opening-balances', 'cheques', date, page],
    queryFn: () =>
      getOutstandingCheques({
        asOfDate: date,
        pageNumber: page,
        pageSize: 50,
      }),
    enabled: Boolean(date),
  });
  const data = unwrap(query.data);
  const rows = rowsOf(data);
  const pages =
    data?.totalPages ??
    (data?.totalCount != null ? Math.ceil(data.totalCount / 50) : null);
  const columns = [
    {
      header: t('accounting:labels.chequeNumber'),
      key: 'chequeNumber',
    },
    {
      header: t('accounting:labels.bank'),
      key: 'bankNameAr',
      type: 'custom',
      render: (row) => accountingName(row, 'bankName'),
    },
    {
      header: t('accounting:labels.amount'),
      key: 'amount',
      type: 'custom',
      render: (row) => <Amount value={row.amount} />,
    },
    {
      header: t('accounting:labels.dueDate'),
      key: 'dueDate',
      type: 'custom',
      render: (row) => formatDate(row.dueDate),
    },
    {
      header: t('accounting:labels.status'),
      key: 'status',
      type: 'custom',
      render: (row) => accountingName(row, 'statusName') || row.status || '—',
    },
    {
      header: t('accounting:labels.party'),
      key: 'partyName',
    },
    {
      header: t('accounting:labels.type'),
      key: 'direction',
      type: 'custom',
      render: (row) =>
        accountingName(row, 'transactionTypeName') ||
        row.direction ||
        row.transactionType ||
        '—',
    },
  ];
  return (
    <div className="space-y-4">
      <p className="rounded-lg bg-sky-50 p-4 text-sm text-sky-800">
        {t(
          'accounting:messages.referenceViewOfIncomingAndOutgoingChequesOutstandingOn'
        )}
      </p>
      {!date ? (
        <p className="text-gray-500">
          {t('accounting:labels.selectAnOpeningDateToViewCheques')}
        </p>
      ) : (
        <QueryState query={query}>
          <Table
            columns={columns}
            data={rows}
            emptyMessage={t('accounting:labels.noOutstandingCheques')}
          />
          <div className="flex items-center gap-3 text-sm">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="rounded-lg border px-3 py-2 disabled:opacity-40"
            >
              {t('accounting:labels.previous')}
            </button>
            <span>
              {t('accounting:labels.page')}
              {page}
              {pages
                ? t('accounting:messages.of', {
                    v0: pages,
                  })
                : ''}
            </span>
            <button
              type="button"
              disabled={pages != null ? page >= pages : rows.length < 50}
              onClick={() => setPage(page + 1)}
              className="rounded-lg border px-3 py-2 disabled:opacity-40"
            >
              {t('accounting:labels.next')}
            </button>
          </div>
        </QueryState>
      )}
    </div>
  );
};
export default OpeningCheques;
