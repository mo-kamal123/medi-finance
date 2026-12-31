import { useTranslation as useTransactionTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import JournalEntryDetailsTable from './journal-entry-details-table';

// Details section: add-row button plus the scrollable entries table
const JournalEntryDetails = ({
  fields,
  control,
  errors,
  register,
  remove,
  append,
  createDetailRow,
  watchedDetails,
  readOnly,
  handleAmountChange,
  handleCustomerChange,
  handleSupplierChange,
  handleLoadInvoiceDetails,
  totalDebit,
  totalCredit,
}) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">
          {transactionT('labels.entryDetails')}
        </h2>
        {!readOnly ? (
          <button
            type="button"
            onClick={() => append(createDetailRow())}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-white hover:bg-primary/90"
          >
            <Plus size={16} />
            {transactionT('labels.addRow')}
          </button>
        ) : null}
      </div>

      <JournalEntryDetailsTable
        fields={fields}
        control={control}
        errors={errors}
        register={register}
        remove={remove}
        watchedDetails={watchedDetails}
        readOnly={readOnly}
        handleAmountChange={handleAmountChange}
        handleCustomerChange={handleCustomerChange}
        handleSupplierChange={handleSupplierChange}
        handleLoadInvoiceDetails={handleLoadInvoiceDetails}
        totalDebit={totalDebit}
        totalCredit={totalCredit}
      />
      {errors.balance?.message && (
        <p role="alert" className="text-sm text-red-500">
          {errors.balance.message}
        </p>
      )}
    </div>
  );
};
export default JournalEntryDetails;
