import { useTranslation as useTransactionTranslation } from 'react-i18next';
// Invoice react-query mutation hooks.

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  closeBatch,
  createBatchInvoice,
  createInvoice,
  deleteInvoice,
  updateInvoice,
} from '../api/invoices-api';
import { invoicesKeys } from './invoices.keys';
import { getErrorMessage, toast } from '../../../../../shared/lib/toast';
export const useCloseBatch = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: closeBatch,
    retry: false,
    onSuccess: async (_, batchNumber) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: invoicesKeys.lists(),
        }),
        queryClient.invalidateQueries({
          queryKey: invoicesKeys.details(),
        }),
        queryClient.invalidateQueries({
          queryKey: invoicesKeys.batch(batchNumber),
        }),
        queryClient.invalidateQueries({
          queryKey: ['batches', 'list'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['journalEntries'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['journalEntry'],
        }),
      ]);
      toast.success(
        transactionT('labels.batchClosingEntryCreatedSuccessfully')
      );
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(
          error,
          transactionT('labels.unableToCreateTheBatchClosingEntry')
        )
      );
    },
  });
};
export const useCreateInvoice = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createInvoice,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: invoicesKeys.lists(),
      });
      await queryClient.invalidateQueries({
        queryKey: invoicesKeys.nextNumber(),
      });
      toast.success(transactionT('labels.invoiceCreatedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, transactionT('labels.unableToCreateTheInvoice'))
      );
    },
  });
};
export const useUpdateInvoice = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateInvoice,
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: invoicesKeys.lists(),
      });
      if (variables?.id) {
        await queryClient.invalidateQueries({
          queryKey: invoicesKeys.detail(variables.id),
        });
      }
      toast.success(transactionT('labels.invoiceUpdatedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, transactionT('labels.unableToUpdateTheInvoice'))
      );
    },
  });
};
export const useDeleteInvoice = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteInvoice,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: invoicesKeys.lists(),
      });
      toast.success(transactionT('labels.invoiceDeletedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, transactionT('labels.unableToDeleteTheInvoice'))
      );
    },
  });
};
export const useCreateBatchInvoice = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBatchInvoice,
    onSuccess: async (_, payload) => {
      await queryClient.invalidateQueries({
        queryKey: invoicesKeys.lists(),
      });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['batches', 'list'],
        }),
        queryClient.invalidateQueries({
          queryKey: invoicesKeys.batch(payload.batchNumber),
        }),
      ]);
      toast.success(transactionT('labels.claimInvoiceCreatedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(
          error,
          transactionT('labels.unableToCreateTheClaimInvoice')
        )
      );
    },
  });
};
