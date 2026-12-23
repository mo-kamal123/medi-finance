import { Amount } from './opening-balance-ui';
import { reconciliationTotals } from './opening-balances.utils';
export const OpeningTable = ({
  columns,
  rows,
  empty = 'لا توجد سطور بعد. ارفع الملف أو أضف سطرًا يدويًا.',
}) => (
  <div className="overflow-x-auto rounded-xl border border-gray-200">
    <table className="w-full whitespace-nowrap text-right text-sm">
      <thead className="bg-gray-50 text-gray-600">
        <tr>
          {columns.map(([label]) => (
            <th key={label} className="p-3 font-semibold">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={row.lineID ?? index} className="border-t border-gray-100">
            {columns.map(([label, render]) => (
              <td key={label} className="p-3">
                {render(row, index) ?? '—'}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
    {!rows.length && (
      <p className="p-8 text-center text-sm text-gray-500">{empty}</p>
    )}
  </div>
);
const cards = [
  ['إجمالي مدين الميزان', 'debit'],
  ['إجمالي دائن الميزان', 'credit'],
  ['الفرق العام', 'difference'],
  ['رصيد العملاء في الميزان', 'customerBalance'],
  ['مجموع البوالص والعملاء', 'customerDetails'],
  ['فرق العملاء', 'customerDifference'],
  ['رصيد الموردين في الميزان', 'supplierBalance'],
  ['مجموع الموردين والباتشات', 'supplierDetails'],
  ['فرق الموردين', 'supplierDifference'],
];
export default function OpeningReview({ batch }) {
  const totals = reconciliationTotals(batch);
  const differences = batch?.reconciliation?.accountDifferences ?? [];
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map(([label, key]) => (
          <div
            key={key}
            className={
              'rounded-xl border p-4 ' +
              (key.toLowerCase().includes('difference') &&
              totals[key] != null &&
              Number(totals[key]) !== 0
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-gray-200 bg-white')
            }
          >
            <p className="text-xs text-gray-500">{label}</p>
            <p className="mt-2 text-xl font-bold">
              <Amount value={totals[key]} />
            </p>
          </div>
        ))}
      </div>
      <p className="text-sm text-gray-500">
        الأرقام ونتائج المطابقة من الخادم فقط. القيم غير المتاحة تظهر — وتمنع
        التحقق والاعتماد.
      </p>
      <h3 className="font-bold">فروق الحسابات</h3>
      <OpeningTable
        rows={differences}
        empty="لم يرسل الخادم تفاصيل المطابقة بعد."
        columns={[
          ['الحساب', (r) => r.accountNameAr ?? r.accountCode],
          ['رصيد الميزان', (r) => <Amount value={r.trialBalanceAmount} />],
          [
            'الرصيد التفصيلي المستورد',
            (r) => <Amount value={r.detailAmount} />,
          ],
          [
            'الفرق',
            (r) => (
              <span
                className={
                  Number(r.difference) !== 0 ? 'text-red-700 font-bold' : ''
                }
              >
                <Amount value={r.difference} />
              </span>
            ),
          ],
          [
            'الحالة',
            (r) =>
              r.isMatched === true
                ? 'مطابق'
                : r.isMatched === false
                  ? 'غير مطابق'
                  : 'بانتظار المطابقة',
          ],
        ]}
      />
    </div>
  );
}
