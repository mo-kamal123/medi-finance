import { accountingT } from '../../../accounting-i18n.js';
import { useMutation } from '@tanstack/react-query';
import { createCost } from '../api/cost-tree';
const useCreateCost = () => {
  return useMutation({
    mutationFn: createCost,
    onSuccess: (data) => {
      console.log('Cost created:', data);
      alert(accountingT('accounting:labels.costCenterCreatedSuccessfully'));
    },
    onError: (err) => {
      console.error('Create failed:', err);
      alert(
        accountingT(
          'accounting:messages.unableToCreateTheCostCenterCheckTheData'
        )
      );
    },
  });
};
export default useCreateCost;
