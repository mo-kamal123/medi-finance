import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { usePermanentlyDeleteJournalEntry } from '../hooks/entries.mutations';
import { canPermanentlyDeleteJournalEntry } from '../utils/journal-entry-deletion';
import { getErrorMessage, toast } from '../../../../shared/lib/toast';

const DeleteJournalEntryButton = ({ entry, entryId }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);
  const mutation = usePermanentlyDeleteJournalEntry();
  const navigate = useNavigate();
  const canDelete = canPermanentlyDeleteJournalEntry(entry);
  const handleDelete = async () => {
    if (!canDelete || submitting.current) return;
    submitting.current = true;
    setError('');
    try {
      await mutation.mutateAsync(entryId);
      navigate('/entries', { replace: true });
    } catch (cause) {
      setError(getErrorMessage(cause, 'تعذر حذف القيد اليومي'));
    } finally {
      submitting.current = false;
    }
  };
  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (!canDelete) {
            toast.info('يجب أن تكون حالة القيد مسودة حتى يمكن حذفه.');
            return;
          }
          setError('');
          setIsOpen(true);
        }}
        className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
      >
        <Trash2 size={18} /> حذف
      </button>
      {isOpen && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-entry-title"
            aria-describedby="delete-entry-description"
            className="w-full max-w-md rounded-2xl bg-white p-6 text-right shadow-xl"
          >
            <h2
              id="delete-entry-title"
              className="text-lg font-semibold text-gray-900"
            >
              حذف القيد نهائياً
            </h2>
            <p id="delete-entry-description" className="mt-3 text-gray-600">
              هل أنت متأكد من حذف القيد {entry.journalEntryNumber || entryId}{' '}
              نهائياً؟ لا يمكن التراجع عن هذا الإجراء.
            </p>
            {error && (
              <p role="alert" className="mt-3 text-sm text-red-600">
                {error}
              </p>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={mutation.isPending}
                onClick={() => setIsOpen(false)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-gray-700 disabled:opacity-50"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={mutation.isPending || !canDelete}
                onClick={handleDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-50"
              >
                {mutation.isPending ? 'جاري الحذف...' : 'تأكيد الحذف النهائي'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
export default DeleteJournalEntryButton;
