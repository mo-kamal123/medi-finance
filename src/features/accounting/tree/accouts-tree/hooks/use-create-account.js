import { accountingT } from '../../../accounting-i18n.js';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createAccount } from '../api/accounts-tree';
import { getErrorMessage, toast } from '../../../../../shared/lib/toast';
const useCreateAccount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAccount,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['accounts'],
        refetchType: 'all',
      });
      toast.success(
        accountingT('accounting:labels.accountCreatedSuccessfully')
      );
    },
    onError: (err) => {
      toast.error(
        getErrorMessage(
          err,
          accountingT(
            'accounting:messages.unableToCreateTheAccountCheckTheData'
          )
        )
      );
    },
  });
};
export default useCreateAccount;
