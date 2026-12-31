import { masterDataT } from '../../master-data-i18n.js';
import { customerAccountParties } from '../utils/customer-account-parties.js';
import { axiosInstance } from '../../../../app/api/axiosInstance';
export const getCustomerAccounts = async (params = {}) => {
  const { data } = await axiosInstance.get('/customers/accounts', {
    params: {
      pageNumber: 1,
      pageSize: 50,
      ...params,
      isActivated: true,
    },
  });
  if (data?.success === false)
    throw Object.assign(
      new Error(
        data.message ||
          masterDataT('masterData:labels.unableToLoadCustomerAccounts')
      ),
      {
        response: {
          data,
        },
      }
    );
  let result = data;
  while (result?.data != null) result = result.data;
  const items = Array.isArray(result)
    ? result
    : (result?.items ?? result?.accounts);
  if (!Array.isArray(items))
    throw new Error(
      masterDataT('masterData:labels.unableToReadCustomerAccounts')
    );
  return {
    items,
  };
};
export const getCustomers = async (params = {}) => {
  const { data } = await axiosInstance.get('/customers', {
    params,
  });
  return {
    items: Array.isArray(data?.data) ? data.data : [],
    totalCount: data.totalCount ?? 0,
    totalPages: data.totalPages ?? 1,
    pageNumber: data.pageNumber ?? 1,
    pageSize: data.pageSize ?? 20,
  };
};
export const getCustomerById = async (id) => {
  const { data } = await axiosInstance.get(`/customers/${id}`);
  return data;
};
export const getCustomerCategories = async () => {
  const { data } = await axiosInstance.get('/lookups/customer-categories');
  return Array.isArray(data) ? data : [];
};
export const getCustomerPolicies = async (
  customerId,
  signal,
  isWithWataniya = true
) => {
  const { data } = await axiosInstance.get('/customers/policies', {
    params: {
      customerId,
      isWithWataniya,
    },
    signal,
  });
  return data;
};
export const exportCustomerConsumption = async (params) => {
  const { data } = await axiosInstance.get(
    '/integrations/hcms/account-export',
    {
      params,
      responseType: 'blob',
    }
  );
  return data;
};
export const getCustomerPartiesFromAccounts = async (params = {}) => {
  const { items } = await getCustomerAccounts(params);
  return {
    items: customerAccountParties(items),
  };
};
