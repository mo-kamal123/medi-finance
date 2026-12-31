import {
  accountingReportsT,
  accountingReportsCurrency as formatCurrency,
} from '../../accounting-reports-i18n.js';
import { useTranslation as useAccountingReportsTranslation } from 'react-i18next';
import { formatNumber } from '../../../../../shared/utils/report-formatters';
const metrics = [
  {
    key: 'batchesCount',
    get label() {
      return accountingReportsT('accountingReports:labels.batchCount');
    },
    count: true,
    tone: 'text-gray-900',
  },
  {
    key: 'suppliersCount',
    get label() {
      return accountingReportsT('accountingReports:labels.supplierCount');
    },
    count: true,
    tone: 'text-gray-900',
  },
  {
    key: 'totalAmount',
    get label() {
      return accountingReportsT('accountingReports:labels.totalInvoices');
    },
    tone: 'text-primary',
  },
  {
    key: 'netAmount',
    get label() {
      return accountingReportsT('accountingReports:labels.netAmounts');
    },
    tone: 'text-primary',
  },
  {
    key: 'paidAmount',
    get label() {
      return accountingReportsT('accountingReports:labels.totalPaid');
    },
    tone: 'text-emerald-700',
  },
  {
    key: 'remainingAmount',
    get label() {
      return accountingReportsT('accountingReports:labels.totalRemaining');
    },
    tone: 'text-red-700',
  },
];
const PayablesSummary = ({ summary }) => {
  const { t: managementT } =
    useAccountingReportsTranslation('accountingReports');
  return (
    <section
      aria-label={managementT('labels.reportSummary')}
      className="overflow-x-auto rounded-lg border border-gray-200 bg-white px-3 py-4"
    >
      <h2 className="sr-only">{managementT('labels.reportSummary')}</h2>
      <dl className="grid min-w-[720px] grid-cols-6 divide-x rtl:divide-x-reverse divide-gray-200">
        {metrics.map(({ key, label, count, tone }) => (
          <div key={key} className="min-w-0 px-4">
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
};
export default PayablesSummary;
