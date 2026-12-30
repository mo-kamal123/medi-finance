import { accountingT } from '../../../accounting-i18n.js';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateCost } from '../api/cost-tree';
const useUpdateCost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateCost,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries(['cost-tree']);
      queryClient.invalidateQueries(['cost-center', variables.id]);
      alert(accountingT('accounting:labels.costCenterUpdatedSuccessfully'));
    },
    onError: (err) => {
      console.error(err);
      alert(accountingT('accounting:labels.unableToUpdateTheCostCenter'));
    },
  });
};
export default useUpdateCost;
