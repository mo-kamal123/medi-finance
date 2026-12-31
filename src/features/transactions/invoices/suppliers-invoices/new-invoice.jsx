import { useTranslation as useTransactionTranslation } from 'react-i18next';
// New supplier invoice page.

import Breadcrumb from '../../../../shared/ui/breadcrumb';
import { useNavigate, useLocation } from 'react-router-dom';
import { useCreateInvoice } from '../shared/hooks/invoices.mutations';
import InvoiceForm from '../shared/components/invoice-form';
const type = 'supplier';
const redirectPath = '/suppliers-invoices';
const NewSupplierInvoice = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const navigate = useNavigate();
  const { state } = useLocation();
  const createInvoiceMutation = useCreateInvoice();
  const handleCreate = async (data) => {
    try {
      await createInvoiceMutation.mutateAsync(data);
      navigate(redirectPath);
    } catch (error) {
      console.error('Error creating invoice:', error);
    }
  };
  const typeLabel = transactionT('labels.supplier116');
  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[
          {
            label: transactionT('labels.supplierInvoices'),
            to: redirectPath,
          },
          {
            label: transactionT('labels.createNewInvoice'),
          },
        ]}
      />
      <header className="rounded-2xl bg-linear-to-r from-primary to-primary/80 px-6 py-6 text-white sm:px-8">
        <h1 className="text-2xl font-bold">
          {transactionT('labels.createNewInvoice388', {
            value1: typeLabel,
          })}
        </h1>
        <p className="mt-1 text-white/80">
          {transactionT('labels.addANewInvoiceToTheSystem', {
            value1: typeLabel,
          })}
        </p>
      </header>

      <InvoiceForm
        invoiceType={type}
        initialParty={
          state?.initialParty?.type === type ? state.initialParty : undefined
        }
        onSubmit={handleCreate}
        isLoading={createInvoiceMutation.isPending}
      />
    </div>
  );
};
export default NewSupplierInvoice;
