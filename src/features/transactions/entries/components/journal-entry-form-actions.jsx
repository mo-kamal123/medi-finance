import { useTranslation as useTransactionTranslation } from 'react-i18next';
// Bottom actions: back link and save/submit button
const JournalEntryFormActions = ({
  navigate,
  readOnly,
  isEditMode,
  createMutation,
  updateMutation,
}) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
      <button
        type="button"
        onClick={() => navigate('/entries')}
        className="rounded-lg border border-gray-400 px-6 py-2 text-gray-700"
      >
        {transactionT('labels.back')}
      </button>
      <button
        type="submit"
        disabled={
          readOnly || createMutation.isPending || updateMutation.isPending
        }
        className="rounded-lg bg-primary px-6 py-2 text-white disabled:opacity-50"
      >
        {isEditMode
          ? transactionT('labels.saveChanges')
          : transactionT('labels.saveEntry')}
      </button>
    </div>
  );
};
export default JournalEntryFormActions;
