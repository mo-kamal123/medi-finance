export const buildInvoicePolicyOptions = (accounts = []) =>
  accounts
    .filter((account) => Number.isSafeInteger(Number(account.customerPolicyID)) && Number(account.customerPolicyID) > 0)
    .map((account) => ({
      value: String(account.customerPolicyID),
      label: account.policyDisplayName || account.accountNameAr || account.accountNameEn ||
        `${account.customerName || ''} - ${account.policyID ?? account.customerPolicyID}`,
      accountCode: account.customerAccountCode ?? account.accountCode ?? '',
    }));
