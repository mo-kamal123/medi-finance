import { useTranslation as useTransactionTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createCashVoucher, updateCashVoucher } from '../api/cash-vouchers.api';
import { cashVouchersKeys } from './cash-vouchers.keys';
import { getErrorMessage, toast } from '../../../../shared/lib/toast';
export const useCreateCashVoucher = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCashVoucher,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: cashVouchersKeys.all,
      });
      toast.success(
        transactionT('labels.receiptOrPaymentVoucherCreatedSuccessfully')
      );
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, transactionT('labels.unableToCreateTheVoucher'))
      );
    },
  });
};
export const useUpdateCashVoucher = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateCashVoucher,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: cashVouchersKeys.all,
      });
      toast.success(transactionT('labels.voucherUpdatedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, transactionT('labels.unableToUpdateTheVoucher'))
      );
    },
  });
};
