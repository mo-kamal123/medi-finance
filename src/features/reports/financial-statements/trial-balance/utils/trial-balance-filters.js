export const hasLevelFilters = (params = {}) =>
  !!(params.fromLevel || params.toLevel);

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
