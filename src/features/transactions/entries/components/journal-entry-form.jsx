import { useTranslation as useTransactionTranslation } from 'react-i18next';
import useJournalEntryForm from '../hooks/use-journal-entry-form';
import JournalEntryHeader from './journal-entry-header';
import { useWatch } from 'react-hook-form';
import JournalEntryHeaderFields from './journal-entry-header-fields';
import JournalEntryDetails from './journal-entry-details';
import JournalEntryFormActions from './journal-entry-form-actions';
import ConfirmModal from '../../../../shared/ui/modal';
const JournalEntryForm = ({
  defaultValues = {},
  mode = 'create',
  showEntryDetailsButton = false,
  viewOnly = false,
  headerActions,
  initialParty,
}) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  // All form state, data fetching, mutations, and handlers live in this hook
  const {
    navigate,
    register,
    control,
    errors,
    submitHandler,
    isSaveConfirmationOpen,
    cancelSave,
    confirmSave,
    fields,
    append,
    remove,
    watchedDetails,
    watchedExchangeRate,
    currencyOptions,
    statusOptions,
    isEditMode,
    entryId,
    createMutation,
    updateMutation,
    postMutation,
    reverseMutation,
    totalDebit,
    totalCredit,
    isPosted,
    isReversed,
    readOnly,
    createDetailRow,
    handleAmountChange,
    handleCustomerChange,
    handleSupplierChange,
    handleLoadInvoiceDetails,
    handlePostEntry,
    handleReverseEntry,
    handleExchangeRateChange,
  } = useJournalEntryForm({
    defaultValues,
    mode,
    viewOnly,
    initialParty,
  });
  const [entryDate, statusID] = useWatch({
    control,
    name: ['entryDate', 'statusID'],
  });
  const entryStatus =
    statusOptions.find((option) => String(option.value) === String(statusID))
      ?.label ||
    defaultValues.statusName ||
    defaultValues.status ||
    '-';
  return (
    <div className="min-w-0 w-full max-w-full space-y-4 md:space-y-6">
      <JournalEntryHeader
        actions={headerActions}
        navigate={navigate}
        isEditMode={isEditMode}
        entryId={entryId}
        entryNumber={defaultValues.journalEntryNumber}
        entryDate={entryDate}
        entryStatus={entryStatus}
        showEntryDetailsButton={showEntryDetailsButton}
        viewOnly={viewOnly}
        postMutation={postMutation}
        reverseMutation={reverseMutation}
        isPosted={isPosted}
        isReversed={isReversed}
        handlePostEntry={handlePostEntry}
        handleReverseEntry={handleReverseEntry}
      />

      <form
        noValidate
        onSubmit={submitHandler}
        className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 md:space-y-6 md:p-6"
      >
        <JournalEntryHeaderFields
          control={control}
          errors={errors}
          register={register}
          statusOptions={statusOptions}
          currencyOptions={currencyOptions}
          watchedExchangeRate={watchedExchangeRate}
          readOnly={readOnly}
          handleExchangeRateChange={handleExchangeRateChange}
        />

        <JournalEntryDetails
          fields={fields}
          control={control}
          errors={errors}
          register={register}
          remove={remove}
          append={append}
          createDetailRow={createDetailRow}
          watchedDetails={watchedDetails}
          readOnly={readOnly}
          handleAmountChange={handleAmountChange}
          handleCustomerChange={handleCustomerChange}
          handleSupplierChange={handleSupplierChange}
          handleLoadInvoiceDetails={handleLoadInvoiceDetails}
          totalDebit={totalDebit}
          totalCredit={totalCredit}
        />

        <JournalEntryFormActions
          navigate={navigate}
          readOnly={readOnly}
          isEditMode={isEditMode}
          createMutation={createMutation}
          updateMutation={updateMutation}
        />
      </form>
      <ConfirmModal
        isOpen={isSaveConfirmationOpen}
        onClose={cancelSave}
        onConfirm={confirmSave}
        title={transactionT('labels.confirmSavingEntry')}
        description={
          isEditMode
            ? transactionT('labels.saveChangesToThisEntry')
            : transactionT('labels.saveThisEntry')
        }
        confirmText={transactionT('labels.save')}
        loadingText={transactionT('labels.saving')}
        confirmClassName="bg-primary hover:bg-primary/90"
        isLoading={createMutation.isPending || updateMutation.isPending}
      />
    </div>
  );
};
export default JournalEntryForm;
