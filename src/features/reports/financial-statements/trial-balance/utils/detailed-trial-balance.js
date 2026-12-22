// Include the ancestor path: one account contains many customers, and the
// same customer can occur under more than one account.
export const trialBalanceNodeKey = (node) =>
  node.nodeKey ?? String(node.accountID);

export const unwrapDetailedNodes = (data) => {
  if (data?.data != null) return unwrapDetailedNodes(data.data);
  if (Array.isArray(data)) return data;
  return (
    data?.nodes ??
    data?.children ??
    data?.accounts ??
    data?.customers ??
    data?.items ??
    []
  );
};

export const normalizeDetailedNodes = (nodes, parent) =>
  nodes.map((node, index) => {
    const accountID = node.accountID ?? node.accountId ?? parent?.accountID;
    const customerID = node.customerID ?? node.customerId ?? parent?.customerID;
    const nodeType =
      node.nodeType ??
      (parent?.nodeType === 'Customer'
        ? 'Detail'
        : customerID != null
          ? 'Customer'
          : 'Account');
    const id =
      node.nodeId ??
      node.nodeID ??
      node.id ??
      (nodeType === 'Account'
        ? accountID
        : nodeType === 'Customer'
          ? customerID
          : index);
    const nodeKey = [parent?.nodeKey, nodeType, id]
      .filter((value) => value != null)
      .join(':');
    const normalized = {
      ...node,
      accountID,
      customerID,
      nodeType,
      nodeKey,
      accountCode:
        node.code ??
        (nodeType === 'Account'
          ? node.accountCode
          : (node.customerCode ??
            node.customerPolicyCode ??
            node.policyNumber)),
      accountNameAr:
        node.nameAr ??
        (nodeType === 'Account'
          ? node.accountNameAr
          : (node.customerNameAr ??
            node.customerName ??
            node.customerPolicyNameAr ??
            node.policyNameAr)),
      accountNameEn:
        node.nameEn ??
        (nodeType === 'Account'
          ? node.accountNameEn
          : (node.customerNameEn ??
            node.customerPolicyNameEn ??
            node.policyNameEn)) ??
        node.name,
      // Standard roots only advertise subaccounts. Leaf accounts may still
      // contain customers in the detailed endpoint.
      hasChildren:
        accountID != null &&
        (nodeType === 'Account' ||
          (nodeType === 'Customer' &&
            customerID != null &&
            node.hasChildren !== false)),
    };
    normalized.children = normalizeDetailedNodes(
      node.children ?? [],
      normalized
    );
    return normalized;
  });

export const buildDetailedChildrenParams = (node, params = {}) => {
  const nodeType = node.nodeType ?? 'Account';
  const accountId = node.accountID ?? node.accountId;
  const customerId = node.customerID ?? node.customerId;
  if (
    accountId == null ||
    !['Account', 'Customer'].includes(nodeType) ||
    (nodeType === 'Customer' && customerId == null)
  ) {
    throw new Error('بيانات الحساب أو العميل غير مكتملة');
  }
  // Identity always comes from the expanded node, never from report filters.
  const {
    customerId: _customerId,
    nodeType: _nodeType,
    accountId: _accountId,
    ...filters
  } = params;
  return {
    ...filters,
    nodeType,
    accountId,
    ...(nodeType === 'Customer' ? { customerId } : {}),
  };
};
