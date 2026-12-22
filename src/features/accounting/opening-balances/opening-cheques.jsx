import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Table from '../../../shared/ui/table';
import { formatDate } from '../../../shared/utils/formatters';
import { getOutstandingCheques } from '../../reports/banking/outstanding-cheques/api/outstanding-cheques.api';
import { rowsOf, unwrap } from './opening-balances.utils';
import { Amount, QueryState } from './opening-balance-ui';

const OpeningCheques = ({ date }) => {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['opening-balances', 'cheques', date, page],
    queryFn: () =>
      getOutstandingCheques({ asOfDate: date, pageNumber: page, pageSize: 50 }),
    enabled: Boolean(date),
  });
  const data = unwrap(query.data);
  const rows = rowsOf(data);
  const pages =
    data?.totalPages ??
    (data?.totalCount != null ? Math.ceil(data.totalCount / 50) : null);
  const columns = [
    { header: 'رقم الشيك', key: 'chequeNumber' },
    { header: 'البنك', key: 'bankNameAr' },
    {
      header: 'القيمة',
      key: 'amount',
      type: 'custom',
      render: (row) => <Amount value={row.amount} />,
    },
    {
      header: 'تاريخ الاستحقاق',
      key: 'dueDate',
      type: 'custom',
      render: (row) => formatDate(row.dueDate),
    },
    {
      header: 'الحالة',
      key: 'status',
      type: 'custom',
      render: (row) => row.statusNameAr ?? row.statusName ?? row.status ?? '—',
    },
    { header: 'الطرف', key: 'partyName' },
    {
      header: 'النوع',
      key: 'direction',
      type: 'custom',
      render: (row) =>
        row.transactionTypeNameAr ??
        row.direction ??
        row.transactionType ??
        '—',
    },
  ];
  return (
    <div className="space-y-4">
      <p className="rounded-lg bg-sky-50 p-4 text-sm text-sky-800">
        عرض مرجعي للشيكات الواردة والصادرة القائمة عند تاريخ الافتتاح. لا تضاف
        قيمتها إلى الأرصدة المحاسبية في هذه الدفعة.
      </p>
      {!date ? (
        <p className="text-gray-500">اختر تاريخ الافتتاح لعرض الشيكات.</p>
      ) : (
        <QueryState query={query}>
          <Table
            columns={columns}
            data={rows}
            emptyMessage="لا توجد شيكات قائمة"
          />
          <div className="flex items-center gap-3 text-sm">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="rounded-lg border px-3 py-2 disabled:opacity-40"
            >
              السابق
            </button>
            <span>
              صفحة {page}
              {pages ? ` من ${pages}` : ''}
            </span>
            <button
              type="button"
              disabled={pages != null ? page >= pages : rows.length < 50}
              onClick={() => setPage(page + 1)}
              className="rounded-lg border px-3 py-2 disabled:opacity-40"
            >
              التالي
            </button>
          </div>
        </QueryState>
      )}
    </div>
  );
};
export default OpeningCheques;
