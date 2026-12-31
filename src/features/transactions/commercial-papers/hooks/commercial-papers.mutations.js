import { useTranslation as useTransactionTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createCommercialPaper,
  deleteCommercialPaper,
  updateCommercialPaper,
} from '../api/commercial-papers.api';
import { commercialPapersKeys } from './commercial-papers.keys';
import { getErrorMessage, toast } from '../../../../shared/lib/toast';
export const useCreateCommercialPaper = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCommercialPaper,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: commercialPapersKeys.lists(),
      });
      toast.success(transactionT('labels.commercialPaperCreatedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(
          error,
          transactionT('labels.unableToCreateCommercialPaper')
        )
      );
    },
  });
};
export const useUpdateCommercialPaper = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateCommercialPaper,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: commercialPapersKeys.lists(),
      });
      if (variables?.id) {
        queryClient.invalidateQueries({
          queryKey: commercialPapersKeys.detail(variables.id),
        });
      }
      toast.success(transactionT('labels.commercialPaperUpdatedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(
          error,
          transactionT('labels.unableToUpdateCommercialPaper')
        )
      );
    },
  });
};
export const useDeleteCommercialPaper = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteCommercialPaper,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: commercialPapersKeys.lists(),
      });
      toast.success(transactionT('labels.commercialPaperDeletedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(
          error,
          transactionT('labels.unableToDeleteCommercialPaper')
        )
      );
    },
  });
};
