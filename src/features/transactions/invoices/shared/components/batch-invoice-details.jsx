import {
  transactionName,
  transactionLabel,
} from '../../../transactions-i18n.js';
import { useTranslation as useTransactionTranslation } from 'react-i18next';
import FormInput from '../../../../../shared/ui/input';
import { formatDate } from '../../../../../shared/utils/formatters';
import { formatCurrency } from '../utils/format-currency';
const BatchInvoiceDetails = ({ invoice }) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const fields = [
    [transactionT('labels.invoiceNumber'), invoice.invoiceNumber],
    [
      transactionT('labels.invoiceType'),
      transactionName(invoice, 'invoiceTypeName'),
    ],
    [transactionT('labels.issueDate'), formatDate(invoice.invoiceDate)],
    [transactionT('labels.dueDate'), formatDate(invoice.dueDate)],
    [transactionT('labels.supplier'), transactionName(invoice, 'supplierName')],
    [transactionT('labels.supplierCode'), invoice.supplierCode],
    [
      transactionT('labels.batchNumber'),
      invoice.batchNumber ?? invoice.batchID,
    ],
    [
      transactionT('labels.financialPeriod'),
      transactionName(invoice, 'financialPeriodName'),
    ],
    [transactionT('labels.status'), transactionLabel(invoice.status)],
  ];
  const details = invoice.details ?? invoice.invoiceDetails ?? [];
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {fields.map(([label, value]) => (
          <FormInput
            key={label}
            label={label}
            aria-label={label}
            value={value ?? ''}
            readOnly
            inputClass="bg-gray-50 text-gray-900"
          />
        ))}
      </div>
      <section aria-labelledby="batch-services-title" className="space-y-4">
        <h2
          id="batch-services-title"
          className="text-xl font-semibold text-gray-800"
        >
          {transactionT('labels.serviceDetails')}
        </h2>
        <div className="max-w-full overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full text-sm">
            <thead className="bg-primary text-white">
              <tr>
                {[
                  transactionT('labels.service'),
                  transactionT('labels.customer'),
                  transactionT('labels.total'),
                ].map((label) => (
                  <th
                    key={label}
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 text-start font-medium"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {details.map((detail, index) => {
                const values = [
                  [
                    transactionT('labels.service'),
                    transactionName(detail, 'serviceName') ||
                      detail.serviceNameEn ||
                      transactionName(detail, 'productServiceName') ||
                      detail.productServiceNameEn ||
                      '',
                  ],
                  [
                    transactionT('labels.customer'),
                    transactionName(detail, 'customerName') ||
                      detail.customerName ||
                      detail.customerNameEn ||
                      '',
                  ],
                  [
                    transactionT('labels.total'),
                    formatCurrency(detail.totalAmount ?? 0),
                  ],
                ];
                return (
                  <tr
                    key={
                      detail.invoiceDetailID ?? detail.batchDetailID ?? index
                    }
                    className="border-t border-gray-100 even:bg-gray-50/50"
                  >
                    {values.map(([label, value]) => (
                      <td key={label} className="p-3">
                        <input
                          type="text"
                          aria-label={`${label} ${index + 1}`}
                          value={value}
                          title={String(value)}
                          readOnly
                          size={Math.max(String(value).length + 2, 12)}
                          className="w-full min-w-36 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-gray-900"
                        />
                      </td>
                    ))}
                  </tr>
                );
              })}
              {details.length === 0 && (
                <tr>
                  <td colSpan={3} className="p-6 text-center text-gray-500">
                    {transactionT(
                      'labels.noServiceDetailsAreAvailableForThisInvoice'
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
export default BatchInvoiceDetails;
