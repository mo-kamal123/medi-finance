import { useTranslation as useTransactionTranslation } from 'react-i18next';
import { CheckCircle2, Eye, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from '../../../../shared/lib/toast';
import {
  usePostJournalEntry,
  useReverseJournalEntry,
} from '../hooks/entries.mutations';
import {
  isJournalEntryPosted,
  isJournalEntryReversed,
} from '../utils/journal-entry.utils';
const JournalEntryActions = ({ entry, disabled = false }) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  // Mutations for posting and reversing the current journal entry
  const postMutation = usePostJournalEntry();
  const reverseMutation = useReverseJournalEntry();
  const isPosting =
    postMutation.isPending &&
    postMutation.variables?.id === entry.journalEntryID;
  const isReversing =
    reverseMutation.isPending &&
    reverseMutation.variables?.id === entry.journalEntryID;
  const isPosted = isJournalEntryPosted(entry);
  const isReversed = isJournalEntryReversed(entry);

  // Post the entry after guarding against already posted/reversed states
  const handlePostEntry = (e) => {
    e.stopPropagation();
    if (isJournalEntryPosted(entry)) {
      toast.info(transactionT('labels.thisEntryHasAlreadyBeenPosted'));
      return;
    }
    if (isJournalEntryReversed(entry)) {
      toast.info(transactionT('labels.aReversedEntryCannotBePosted'));
      return;
    }
    postMutation.mutate({
      id: entry.journalEntryID,
      postedBy: 'ms',
    });
  };

  // Reverse the entry after guarding against already reversed/not posted states
  const handleReverseEntry = (e) => {
    e.stopPropagation();
    if (isJournalEntryReversed(entry)) {
      toast.info(transactionT('labels.thisEntryHasAlreadyBeenReversed'));
      return;
    }
    if (!isJournalEntryPosted(entry)) {
      toast.info(transactionT('labels.postTheEntryBeforeReversingIt'));
      return;
    }
    reverseMutation.mutate({
      id: entry.journalEntryID,
      reversedBy: 'ms',
    });
  };
  return (
    <div className="flex items-center justify-center gap-3">
      <Link
        to={`/entries/${entry.journalEntryID}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(event) => event.stopPropagation()}
        className="text-gray-500 transition-colors hover:text-blue-800"
        title={transactionT('labels.view')}
      >
        <Eye size={18} />
      </Link>

      <button
        type="button"
        onClick={handlePostEntry}
        disabled={
          disabled || isPosting || isReversing || isPosted || isReversed
        }
        className="text-emerald-600 transition-colors hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
        title={transactionT('labels.post')}
      >
        <CheckCircle2 size={18} />
      </button>

      <button
        type="button"
        onClick={handleReverseEntry}
        disabled={
          disabled || isPosting || isReversing || !isPosted || isReversed
        }
        className="text-red-600 transition-colors hover:text-amber-800 disabled:cursor-not-allowed disabled:opacity-40"
        title={transactionT('labels.reverseEntry')}
      >
        <RotateCcw size={18} />
      </button>
    </div>
  );
};
export default JournalEntryActions;
