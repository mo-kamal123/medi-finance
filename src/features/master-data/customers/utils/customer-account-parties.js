export const customerAccountPartyKey = (account) =>
  `${account.customerID ?? account.customerId ?? ''}:${account.customerPolicyID ?? account.customerPolicyId ?? ''}`;

export const matchesCustomerAccountParty = (
  account,
  customerID,
  customerPolicyID
) =>
  String(account.customerID ?? account.customerId ?? '') ===
    String(customerID ?? '') &&
  String(account.customerPolicyID ?? account.customerPolicyId ?? '') ===
    String(customerPolicyID ?? '');

export const customerAccountParties = (accounts) => {
  const parties = new Map();
  for (const account of accounts) {
    const id = account.customerID ?? account.customerId;
    const policy = account.customerPolicyID ?? account.customerPolicyId ?? null;
    if (
      !['string', 'number'].includes(typeof id) ||
      !Number.isSafeInteger(Number(id)) ||
      Number(id) <= 0
    )
      continue;
    if (
      policy != null &&
      (!['string', 'number'].includes(typeof policy) ||
        !Number.isSafeInteger(Number(policy)) ||
        Number(policy) <= 0)
    )
      continue;
    const party = {
      ...account,
      customerID: Number(id),
      customerPolicyID: policy == null ? null : Number(policy),
      clientName:
        account.accountNameAr ||
        account.accountNameEn ||
        account.customerNameAr ||
        account.customerName ||
        account.clientName ||
        account.customerNameEn ||
        '',
    };
    // A customer's policies are distinct selectable parties. Collapse only
    // duplicate records for the same customer + policy.
    const key = customerAccountPartyKey(party);
    if (!parties.has(key)) parties.set(key, party);
  }
  return [...parties.values()];
};
