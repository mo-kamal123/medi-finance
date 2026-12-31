import { useTranslation as useTransactionTranslation } from 'react-i18next';
import { Wallet } from 'lucide-react';
import { formatCurrency } from '../utils/format-currency';
const InvoiceSummaryCards = ({ invoice, totals, showPayments = true }) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  if (!invoice?.invoiceID && !totals) return null;
  const totalAmount = totals?.totalAmount ?? invoice?.totalAmount ?? 0;
  const netAmount = totals?.netAmount ?? invoice?.netAmount ?? 0;
  const taxAmount = totals?.taxAmount ?? invoice?.taxAmount ?? 0;
  const totalDiscounts =
    totals?.totalDiscounts ??
    invoice?.totalDiscounts ??
    invoice?.discountAmount ??
    0;
  const paidAmount = invoice?.paidAmount ?? 0;
  const remainingAmount = totals
    ? netAmount - paidAmount
    : (invoice?.remainingAmount ?? netAmount - paidAmount);
  const items = [
    {
      label: transactionT('labels.invoiceTotal'),
      value: totalAmount,
      color: 'text-gray-900',
    },
    {
      label: transactionT('labels.totalDiscounts'),
      value: totalDiscounts,
      color: 'text-rose-600',
    },
    {
      label: transactionT('labels.tax441'),
      value: taxAmount,
      color: 'text-gray-900',
    },
    ...(showPayments
      ? [
          {
            label: transactionT('labels.paid'),
            value: paidAmount,
            color: 'text-emerald-600',
          },
          {
            label: transactionT('labels.remaining'),
            value: remainingAmount,
            color: 'text-amber-700',
          },
        ]
      : []),
  ];
  return (
    <section
      aria-label={transactionT('labels.invoiceAmountSummary')}
      className="overflow-hidden rounded-2xl border border-gray-200 bg-white"
    >
      <div className="flex flex-col lg:flex-row">
        <div className="flex shrink-0 items-center gap-4 border-b border-primary/10 bg-primary/5 px-6 py-6 lg:w-72 lg:border-b-0 lg:border-e">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-primary">
            <Wallet size={24} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-medium text-primary">
              {transactionT('labels.netInvoiceAmount')}
            </h2>
            <p
              className="mt-2 text-2xl font-bold tabular-nums text-primary"
              dir="ltr"
            >
              {formatCurrency(netAmount)}
            </p>
          </div>
        </div>
        <dl
          className={`grid min-w-0 flex-1 grid-cols-2 gap-x-6 gap-y-5 p-6 sm:grid-cols-3 ${showPayments ? 'xl:grid-cols-5' : ''}`}
        >
          {items.map(({ label, value, color }) => (
            <div key={label} className="min-w-0">
              <dt className="text-sm text-gray-500">{label}</dt>
              <dd
                className={`mt-2 w-fit max-w-full wrap-break-word text-lg font-semibold tabular-nums ${color}`}
                dir="ltr"
              >
                {formatCurrency(value)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};
export default InvoiceSummaryCards;
