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
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createJournalEntry,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['journalEntries'],
        refetchType: 'all',
      });
      toast.success('تم حفظ القيد اليومي بنجاح');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'تعذر حفظ القيد اليومي'));
    },
  });
};

export const useUpdateJournalEntry = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateJournalEntry,
    onSuccess: (_, variables) => {
      invalidateEntryQueries(queryClient, variables.id);
      toast.success('تم تحديث القيد اليومي بنجاح');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'تعذر تحديث القيد اليومي'));
    },
  });
};

export const usePostJournalEntry = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: postJournalEntry,
    onSuccess: (_, variables) => {
      invalidateEntryQueries(queryClient, variables.id);
      toast.success('تم ترحيل القيد بنجاح');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'تعذر ترحيل القيد'));
    },
  });
};

export const usePostBulkJournalEntries = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postBulkJournalEntries,
    onSuccess: (data) => {
      invalidateEntryQueries(queryClient);
      queryClient.invalidateQueries({ queryKey: ['journalEntry'], refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ['trial-balance'] });
      toast.success(data?.message || 'تم تنفيذ الترحيل الجماعي بنجاح');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'تعذر ترحيل القيود'));
    },
  });
};

export const useReverseJournalEntry = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: reverseJournalEntry,
    onSuccess: (_, variables) => {
      invalidateEntryQueries(queryClient, variables.id);
      toast.success('تم عكس القيد بنجاح');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'تعذر عكس القيد'));
    },
  });
};

export const usePermanentlyDeleteJournalEntry = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: permanentlyDeleteJournalEntry,
    onSuccess: (_, id) => {
      queryClient.removeQueries({
        queryKey: ['journalEntry', id],
        exact: true,
      });
      queryClient.invalidateQueries({ queryKey: ['journalEntries'] });
      toast.success('تم حذف القيد اليومي نهائياً');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'تعذر حذف القيد اليومي'));
    },
  });
};
