import { useTranslation as useTransactionTranslation } from 'react-i18next';
// Totals cards + submit button.

import { formatCurrency } from '../utils/format-currency';
const InvoiceTotals = ({
  totalAmount,
  totalDiscounts,
  netAmount,
  isLoading,
  disabled,
  showSummary = true,
}) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  return (
    <div className="space-y-4">
      {showSummary && (
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-gray-200 bg-gray-50 p-4 md:grid-cols-3">
          <div className="rounded-xl bg-white p-4 border border-gray-200">
            <p className="text-sm text-gray-500">
              {transactionT('labels.invoiceTotal')}
            </p>
            <p className="mt-2 text-lg font-semibold text-gray-900">
              {formatCurrency(totalAmount)}
            </p>
          </div>

          <div className="rounded-xl bg-white p-4 border border-gray-200">
            <p className="text-sm text-gray-500">
              {transactionT('labels.totalDiscounts')}
            </p>
            <p className="mt-2 text-lg font-semibold text-red-500">
              {formatCurrency(totalDiscounts)}
            </p>
          </div>

          <div className="rounded-xl bg-white p-4 border border-gray-200">
            <p className="text-sm text-gray-500">
              {transactionT('labels.netInvoiceAmount')}
            </p>
            <p className="mt-2 text-lg font-semibold text-primary">
              {formatCurrency(netAmount)}
            </p>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isLoading || disabled}
          className="px-8 py-2 rounded-xl bg-primary text-white hover:bg-primary/90 transition disabled:opacity-50"
        >
          {transactionT('labels.saveInvoice')}
        </button>
      </div>
    </div>
  );
};
export default InvoiceTotals;
