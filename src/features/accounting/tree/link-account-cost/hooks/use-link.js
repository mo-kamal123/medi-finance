import { accountingT } from '../../../accounting-i18n.js';
import { useMutation } from '@tanstack/react-query';
import { linkAccountToCostCenter } from '../api/link-api';
const useLinkAccountCostCenter = () => {
  return useMutation({
    mutationFn: linkAccountToCostCenter,
    onSuccess: (data) => {
      alert(
        accountingT('accounting:labels.accountLinkedToCostCenterSuccessfully')
      );
      console.log('Link success:', data);
    },
    onError: (error) => {
      alert(accountingT('accounting:labels.unableToLinkCheckTheData'));
      console.error('Link error:', error);
    },
  });
};
export default useLinkAccountCostCenter;
