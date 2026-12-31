import { useTranslation as useTransactionTranslation } from 'react-i18next';
import { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import DateInput from '../../../../shared/ui/date-input';
import FormInput from '../../../../shared/ui/input';
import { buildBulkPostJournalEntriesPayload } from '../utils/bulk-post-journal-entries.js';
const BulkPostJournalEntries = ({
  selectedEntries,
  filters,
  mutation,
  onClose,
  onSuccess,
}) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const [mode, setMode] = useState(
    selectedEntries.length ? 'selected' : 'filters'
  );
  const [criteria, setCriteria] = useState({
    fromDate: filters.fromDate || '',
    toDate: filters.toDate || '',
  });
  let payload;
  let validationError = '';
  try {
    payload = buildBulkPostJournalEntriesPayload(
      mode === 'selected'
        ? {
            journalEntryIds: selectedEntries.map(
              (entry) => entry.journalEntryID
            ),
          }
        : criteria
    );
  } catch (error) {
    validationError = error.message;
  }
  const handleSubmit = (event) => {
    event.preventDefault();
    if (!payload || mutation.isPending) return;
    mutation.mutate(payload, {
      onSuccess,
    });
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-post-title"
        className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 id="bulk-post-title" className="text-lg font-bold text-gray-900">
          {transactionT('labels.postJournalEntriesInBulk')}
        </h2>
        <fieldset
          disabled={mutation.isPending}
          className="space-y-4 disabled:opacity-60"
        >
          <FormInput
            as="select"
            label={transactionT('labels.postingScope')}
            value={mode}
            onChange={(event) => setMode(event.target.value)}
          >
            {selectedEntries.length > 0 && (
              <option value="selected">
                {transactionT('labels.selectedEntries', {
                  value1: selectedEntries.length,
                })}
              </option>
            )}
            <option value="filters">
              {transactionT('labels.byDateRange')}
            </option>
          </FormInput>
          {mode === 'selected' ? (
            <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
              <p>
                {transactionT('selection.posting', {
                  count: selectedEntries.length,
                })}
              </p>
              <p className="mt-2 break-words">
                {selectedEntries
                  .map(
                    (entry) => entry.journalEntryNumber || entry.journalEntryID
                  )
                  .join(transactionT('labels.separator'))}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <DateInput
                  label={transactionT('labels.fromDate')}
                  value={criteria.fromDate}
                  onChange={(event) =>
                    setCriteria((prev) => ({
                      ...prev,
                      fromDate: event.target.value,
                    }))
                  }
                />
                <DateInput
                  label={transactionT('labels.toDate')}
                  value={criteria.toDate}
                  onChange={(event) =>
                    setCriteria((prev) => ({
                      ...prev,
                      toDate: event.target.value,
                    }))
                  }
                />
              </div>
              <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                {transactionT(
                  'labels.postingIncludesAllEntriesMatchingTheDatesAboveAcrossAll'
                )}
              </p>
            </>
          )}
        </fieldset>
        {validationError && (
          <p role="alert" className="text-sm text-red-600">
            {validationError}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={onClose}
            className="rounded-lg border border-gray-200 px-4 py-2 text-gray-700 disabled:opacity-50"
          >
            {transactionT('labels.cancel')}
          </button>
          <button
            type="submit"
            disabled={mutation.isPending || !!validationError}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {mutation.isPending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <CheckCircle2 size={16} />
            )}
            {mutation.isPending
              ? transactionT('labels.posting')
              : transactionT('labels.confirmPosting')}
          </button>
        </div>
      </form>
    </div>
  );
};
export default BulkPostJournalEntries;
