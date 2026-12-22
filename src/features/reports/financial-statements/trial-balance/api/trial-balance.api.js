import {
  buildDetailedChildrenParams,
  normalizeDetailedNodes,
  unwrapDetailedNodes,
} from '../utils/detailed-trial-balance.js';
import { axiosInstance } from '../../../../../app/api/axiosInstance';
import {
  buildTrialBalanceParams,
  getTrialBalancePath,
} from '../utils/trial-balance-filters.js';

const unwrapAccounts = (data) => {
  if (data?.data != null) return unwrapAccounts(data.data);
  if (data && Array.isArray(data.accounts)) return data;
  if (Array.isArray(data))
    return {
      accounts: data,
      totalAggregatedDebit: 0,
      totalAggregatedCredit: 0,
      totalCount: data.length,
    };
  return {
    accounts: [],
    totalAggregatedDebit: 0,
    totalAggregatedCredit: 0,
    totalCount: 0,
  };
};

export const getTrialBalanceRoots = async (params = {}) => {
  const { data } = await axiosInstance.get(getTrialBalancePath(params), {
    params: buildTrialBalanceParams(params),
  });
  return unwrapAccounts(data);
};

export const getTrialBalanceChildren = async (accountId, params = {}) => {
  const { data } = await axiosInstance.get(
    `/reports/trial-balance/${accountId}/children`,
    { params: buildTrialBalanceParams(params) }
  );
  const result = unwrapAccounts(data);
  return result.accounts;
};

export const getTrialBalanceExportExcel = async (params = {}) => {
  const { data } = await axiosInstance.get(
    '/reports/trial-balance/export-excel',
    {
      params: buildTrialBalanceParams(params),
      responseType: 'blob',
    }
  );
  return data;
};

export const getDetailedTrialBalanceChildren = async (node, params = {}) => {
  const { data } = await axiosInstance.get(
    '/reports/trial-balance/detailed/children',
    {
      params: buildDetailedChildrenParams(
        node,
        buildTrialBalanceParams(params)
      ),
    }
  );
  return normalizeDetailedNodes(unwrapDetailedNodes(data), node);
};
