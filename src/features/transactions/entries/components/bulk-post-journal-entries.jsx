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
    mutation.mutate(payload, { onSuccess });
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
          ترحيل القيود جماعيًا
        </h2>
        <fieldset
          disabled={mutation.isPending}
          className="space-y-4 disabled:opacity-60"
        >
          <FormInput
            as="select"
            label="نطاق الترحيل"
            value={mode}
            onChange={(event) => setMode(event.target.value)}
          >
            {selectedEntries.length > 0 && (
              <option value="selected">
                القيود المحددة ({selectedEntries.length})
              </option>
            )}
            <option value="filters">حسب التواريخ</option>
          </FormInput>
          {mode === 'selected' ? (
            <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
              <p>
                سيتم ترحيل {selectedEntries.length} قيدًا محددًا من الصفحة
                الحالية:
              </p>
              <p className="mt-2 break-words">
                {selectedEntries
                  .map(
                    (entry) => entry.journalEntryNumber || entry.journalEntryID
                  )
                  .join('، ')}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <DateInput
                  label="من تاريخ"
                  value={criteria.fromDate}
                  onChange={(event) =>
                    setCriteria((prev) => ({
                      ...prev,
                      fromDate: event.target.value,
                    }))
                  }
                />
                <DateInput
                  label="إلى تاريخ"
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
                يشمل الترحيل جميع القيود المطابقة للتواريخ أعلاه، عبر كل
                الصفحات. فلاتر رقم القيد والمرجع والنوع والحالة في القائمة لا
                تدخل في هذا النطاق.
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
            إلغاء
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
            {mutation.isPending ? 'جاري الترحيل...' : 'تأكيد الترحيل'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default BulkPostJournalEntries;
