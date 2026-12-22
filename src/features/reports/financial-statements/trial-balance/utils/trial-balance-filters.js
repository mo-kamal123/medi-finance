export const hasLevelFilters = (params = {}) =>
  !!(params.fromLevel || params.toLevel);

// Level reports return a flat collection. Nest only the accounts included in
// that range, so expanding a row never fetches accounts outside the filter.
export const buildLevelTree = (accounts = []) => {
  const nodes = new Map(
    accounts.map((account) => [
      String(account.accountID),
      {
        ...account,
        children: [],
        hasChildren: false,
      },
    ])
  );
  const roots = [];
  for (const node of nodes.values()) {
    const parentId =
      node.parentAccountID ??
      node.parentAccountId ??
      node.parentID ??
      node.parentId;
    const parent = parentId == null ? null : nodes.get(String(parentId));
    const ancestors = new Set([String(node.accountID)]);
    let ancestor = parent;
    while (ancestor && !ancestors.has(String(ancestor.accountID))) {
      ancestors.add(String(ancestor.accountID));
      const nextId =
        ancestor.parentAccountID ??
        ancestor.parentAccountId ??
        ancestor.parentID ??
        ancestor.parentId;
      ancestor = nextId == null ? null : nodes.get(String(nextId));
    }
    if (parent && !ancestor) {
      parent.children.push(node);
      parent.hasChildren = true;
    } else roots.push(node);
  }
  return roots;
};

export const buildTrialBalanceParams = (params = {}) => {
  const result = {
    ...params,
    includeOpeningBalance: params.includeOpeningBalance ?? true,
  };
  for (const key of [
    'financialPeriodId',
    'fromDate',
    'toDate',
    'costCenterId',
    'filterByCostCenter',
    'fromLevel',
    'toLevel',
  ]) {
    if (!result[key]) delete result[key];
  }
  // Keep each bound optional: fromLevel alone selects exactly that level.
  return result;
};

export const getTrialBalancePath = (params = {}) =>
  hasLevelFilters(params)
    ? '/reports/trial-balance'
    : '/reports/trial-balance/roots';
