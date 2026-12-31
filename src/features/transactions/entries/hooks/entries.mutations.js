import { useTranslation as useTransactionTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createJournalEntry,
  permanentlyDeleteJournalEntry,
  postJournalEntry,
  postBulkJournalEntries,
  reverseJournalEntry,
  updateJournalEntry,
} from '../api/entries.api';
import { getErrorMessage, toast } from '../../../../shared/lib/toast';
const invalidateEntryQueries = (queryClient, id) => {
  queryClient.invalidateQueries({
    queryKey: ['journalEntries'],
    refetchType: 'all',
  });
  if (id) {
    queryClient.invalidateQueries({
      queryKey: ['journalEntry', id],
      refetchType: 'all',
    });
  }
};
export const useCreateJournalEntry = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createJournalEntry,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['journalEntries'],
        refetchType: 'all',
      });
      toast.success(transactionT('labels.journalEntrySavedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(
          error,
          transactionT('labels.unableToSaveTheJournalEntry')
        )
      );
    },
  });
};
export const useUpdateJournalEntry = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateJournalEntry,
    onSuccess: (_, variables) => {
      invalidateEntryQueries(queryClient, variables.id);
      toast.success(transactionT('labels.journalEntryUpdatedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(
          error,
          transactionT('labels.unableToUpdateTheJournalEntry')
        )
      );
    },
  });
};
export const usePostJournalEntry = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postJournalEntry,
    onSuccess: (_, variables) => {
      invalidateEntryQueries(queryClient, variables.id);
      toast.success(transactionT('labels.entryPostedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, transactionT('labels.unableToPostTheEntry'))
      );
    },
  });
};
export const usePostBulkJournalEntries = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postBulkJournalEntries,
    onSuccess: (data) => {
      invalidateEntryQueries(queryClient);
      queryClient.invalidateQueries({
        queryKey: ['journalEntry'],
        refetchType: 'all',
      });
      queryClient.invalidateQueries({
        queryKey: ['trial-balance'],
      });
      toast.success(
        data?.message || transactionT('labels.bulkPostingCompletedSuccessfully')
      );
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(
          error,
          transactionT('labels.unableToPostJournalEntries')
        )
      );
    },
  });
};
export const useReverseJournalEntry = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reverseJournalEntry,
    onSuccess: (_, variables) => {
      invalidateEntryQueries(queryClient, variables.id);
      toast.success(transactionT('labels.entryReversedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, transactionT('labels.unableToReverseTheEntry'))
      );
    },
  });
};
export const usePermanentlyDeleteJournalEntry = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: permanentlyDeleteJournalEntry,
    onSuccess: (_, id) => {
      queryClient.removeQueries({
        queryKey: ['journalEntry', id],
        exact: true,
      });
      queryClient.invalidateQueries({
        queryKey: ['journalEntries'],
      });
      toast.success(transactionT('labels.journalEntryPermanentlyDeleted'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(
          error,
          transactionT('labels.unableToDeleteTheJournalEntry')
        )
      );
    },
  });
};
