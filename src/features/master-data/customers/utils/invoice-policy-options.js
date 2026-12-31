import { masterDataName } from '../../master-data-i18n.js';
export const buildInvoicePolicyOptions = (accounts = []) =>
  accounts
    .filter(
      (account) =>
        Number.isSafeInteger(Number(account.customerPolicyID)) &&
        Number(account.customerPolicyID) > 0
    )
    .map((account) => ({
      value: String(account.customerPolicyID),
      get label() {
        return (
          masterDataName(account, 'policyDisplayName') ||
          masterDataName(account, 'accountName') ||
          `${masterDataName(account, 'customerName')} - ${account.policyID ?? account.customerPolicyID}`
        );
      },
      accountCode: account.customerAccountCode ?? account.accountCode ?? '',
    }));
