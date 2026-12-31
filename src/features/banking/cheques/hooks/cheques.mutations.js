import { useTranslation as useBankingTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createCheque,
  updateCheque,
  deleteCheque,
  updateChequeStatus,
  uploadChequeAttachment,
  voidCheque,
} from '../api/cheques.api';
import { chequesKeys } from './cheques.keys';
import { getErrorMessage, toast } from '../../../../shared/lib/toast';
import { getChequeErrorMessage } from '../utils/cheque-payload';
const invalidateInvoiceBalances = (queryClient) => {
  for (const queryKey of [
    ['cheques', 'eligible-invoices'],
    ['invoices'],
    ['batches'],
  ]) {
    queryClient.invalidateQueries({
      queryKey,
    });
  }
};
export const useVoidCheque = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: voidCheque,
    retry: false,
    onSuccess: async () => {
      const keys = [
        chequesKeys.all,
        ['invoices'],
        ['batches'],
        ['banks'],
        ['general-account-report'],
        ['bank-cheques-report'],
        ['bank-cheques-summary'],
        ['outstanding-cheques'],
        ['bank-statement'],
        ['bank-balances'],
        ['bank-transactions-report'],
        ['general-ledger'],
        ['trial-balance'],
        ['journalEntries'],
        ['journalEntry'],
      ];
      await Promise.all(
        keys.map((queryKey) =>
          queryClient.invalidateQueries({
            queryKey,
          })
        )
      );
      toast.success(bankT('labels.chequeVoidedSuccessfully'));
    },
    onError: (error) =>
      toast.error(
        getErrorMessage(error, bankT('labels.unableToVoidTheCheque'))
      ),
  });
};
export const useUploadChequeAttachment = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: uploadChequeAttachment,
    retry: false,
    onSuccess: async (_, { id }) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: chequesKeys.detail(id),
        }),
        queryClient.invalidateQueries({
          queryKey: ['cheques', 'list'],
        }),
      ]);
      toast.success(bankT('labels.chequeAttachmentUploadedSuccessfully'));
    },
  });
};
export const useCreateCheque = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCheque,
    onSuccess: () => {
      invalidateInvoiceBalances(queryClient);
      queryClient.invalidateQueries({
        queryKey: chequesKeys.lists(),
      });
      toast.success(bankT('labels.chequeSavedSuccessfully'));
    },
    onError: (error) => {
      toast.error(getChequeErrorMessage(error));
    },
  });
};
export const useUpdateCheque = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateCheque,
    onSuccess: (_, variables) => {
      invalidateInvoiceBalances(queryClient);
      queryClient.invalidateQueries({
        queryKey: chequesKeys.lists(),
      });
      if (variables?.id !== null && variables?.id !== undefined) {
        queryClient.invalidateQueries({
          queryKey: chequesKeys.detail(variables.id),
        });
      }
      toast.success(bankT('labels.chequeUpdatedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, bankT('labels.unableToUpdateTheCheque'))
      );
    },
  });
};
export const useDeleteCheque = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteCheque,
    onSuccess: () => {
      invalidateInvoiceBalances(queryClient);
      queryClient.invalidateQueries({
        queryKey: chequesKeys.lists(),
      });
      toast.success(bankT('labels.chequeDeletedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, bankT('labels.unableToDeleteTheCheque'))
      );
    },
  });
};
export const useUpdateChequeStatus = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateChequeStatus,
    onSuccess: (_, variables) => {
      invalidateInvoiceBalances(queryClient);
      queryClient.invalidateQueries({
        queryKey: chequesKeys.lists(),
      });
      if (variables?.id !== null && variables?.id !== undefined) {
        queryClient.invalidateQueries({
          queryKey: chequesKeys.detail(variables.id),
        });
      }
      toast.success(bankT('labels.chequeStatusUpdatedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, bankT('labels.unableToUpdateChequeStatus'))
      );
    },
  });
};
