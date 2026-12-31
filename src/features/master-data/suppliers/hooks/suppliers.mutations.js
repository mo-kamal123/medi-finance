import { useTranslation as useMasterDataTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as api from '../api/suppliers.api';
import { suppliersKeys } from './suppliers.keys';
import { getErrorMessage, toast } from '../../../../shared/lib/toast';
export const useUpdateSupplierFinanceInfo = () => {
  const { t: dataT } = useMasterDataTranslation('masterData');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.updateSupplierFinanceInfo,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: suppliersKeys.detail(variables.id),
      });
      toast.success(dataT('labels.financialInformationUpdatedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(
          error,
          dataT('labels.unableToUpdateFinancialInformation')
        )
      );
    },
  });
};
