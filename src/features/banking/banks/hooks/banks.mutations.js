import { useTranslation as useBankingTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createBank,
  updateBank,
  deleteBank,
  createBankAccount,
  updateBankAccount,
  deleteBankAccount,
  createBankTransfer,
  approveBankTransfer,
  cancelBankTransfer,
} from '../api/banks.api';
import { banksKeys } from './banks.keys';
import { getErrorMessage, toast } from '../../../../shared/lib/toast';
export const useCreateBank = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBank,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: banksKeys.all,
      });
      toast.success(bankT('labels.bankSavedSuccessfully'));
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, bankT('labels.unableToSaveTheBank')));
    },
  });
};
export const useUpdateBank = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateBank,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: banksKeys.all,
      });
      queryClient.invalidateQueries({
        queryKey: banksKeys.detail(variables.id),
      });
      toast.success(bankT('labels.bankUpdatedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, bankT('labels.unableToUpdateTheBank'))
      );
    },
  });
};
export const useDeleteBank = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteBank,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: banksKeys.all,
      });
      toast.success(bankT('labels.bankDeletedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, bankT('labels.unableToDeleteTheBank'))
      );
    },
  });
};
export const useCreateBankAccount = (bankId) => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBankAccount,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: banksKeys.accounts(bankId),
      });
      queryClient.invalidateQueries({
        queryKey: banksKeys.detail(bankId),
      });
      toast.success(bankT('labels.bankAccountSavedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, bankT('labels.unableToSaveTheBankAccount'))
      );
    },
  });
};
export const useUpdateBankAccount = (bankId) => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateBankAccount,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: banksKeys.accounts(bankId),
      });
      queryClient.invalidateQueries({
        queryKey: banksKeys.accountDetail(variables.id),
      });
      queryClient.invalidateQueries({
        queryKey: banksKeys.detail(bankId),
      });
      toast.success(bankT('labels.bankAccountUpdatedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, bankT('labels.unableToUpdateTheBankAccount'))
      );
    },
  });
};
export const useDeleteBankAccount = (bankId) => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteBankAccount,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: banksKeys.accounts(bankId),
      });
      queryClient.invalidateQueries({
        queryKey: banksKeys.detail(bankId),
      });
      toast.success(bankT('labels.bankAccountDeletedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, bankT('labels.unableToDeleteTheBankAccount'))
      );
    },
  });
};
export const useCreateBankTransfer = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBankTransfer,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: banksKeys.all,
      });
      toast.success(bankT('labels.transferCompletedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, bankT('labels.unableToCompleteTheTransfer'))
      );
    },
  });
};
const invalidateTransfers = (queryClient, id) => {
  queryClient.invalidateQueries({
    queryKey: banksKeys.transfers(),
  });
  if (id !== null && id !== undefined) {
    queryClient.invalidateQueries({
      queryKey: banksKeys.transferDetail(id),
    });
  }
};
export const useApproveBankTransfer = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: approveBankTransfer,
    onSuccess: (_, id) => {
      invalidateTransfers(queryClient, id);
      toast.success(bankT('labels.transferApprovedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, bankT('labels.unableToApproveTheTransfer'))
      );
    },
  });
};
export const useCancelBankTransfer = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelBankTransfer,
    onSuccess: (_, variables) => {
      invalidateTransfers(queryClient, variables?.id);
      toast.success(bankT('labels.transferCancelledSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, bankT('labels.unableToCancelTheTransfer'))
      );
    },
  });
};
