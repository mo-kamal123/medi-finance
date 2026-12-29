import {
  formatCurrency,
  formatNumber,
} from '../../../../../shared/utils/report-formatters';

const metrics = [
  {
    key: 'batchesCount',
    label: 'عدد الباتشات',
    count: true,
    tone: 'text-gray-900',
  },
  {
    key: 'suppliersCount',
    label: 'عدد الموردين',
    count: true,
    tone: 'text-gray-900',
  },
  { key: 'totalAmount', label: 'إجمالي الفواتير', tone: 'text-primary' },
  { key: 'netAmount', label: 'صافي المبالغ', tone: 'text-primary' },
  { key: 'paidAmount', label: 'إجمالي المدفوع', tone: 'text-emerald-700' },
  { key: 'remainingAmount', label: 'إجمالي المتبقي', tone: 'text-red-700' },
];

const PayablesSummary = ({ summary }) => (
  <section
    aria-label="ملخص التقرير"
    className="overflow-x-auto rounded-lg border border-gray-200 bg-white px-3 py-4"
  >
    <h2 className="sr-only">ملخص التقرير</h2>
    <dl className="grid min-w-[720px] grid-cols-6 divide-x divide-x-reverse divide-gray-200">
      {metrics.map(({ key, label, count, tone }) => (
        <div
          key={key}
          className="min-w-0 px-4"
        >
          <dt className="whitespace-nowrap text-sm text-gray-600">{label}</dt>
          <dd
            className={`mt-2 whitespace-nowrap text-lg font-bold tabular-nums ${tone}`}
          >
            <bdi>
              {summary[key] == null
                ? '—'
                : count
                  ? formatNumber(summary[key])
                  : formatCurrency(summary[key])}
            </bdi>
          </dd>
        </div>
      ))}
    </dl>
  </section>
);

export default PayablesSummary;
