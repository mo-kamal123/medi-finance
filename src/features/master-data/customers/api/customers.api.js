import { axiosInstance } from '../../../../app/api/axiosInstance';

export const getCustomerAccounts = async (params = {}) => {
  const { data } = await axiosInstance.get('/customers/accounts', {
    params: { ...params, isActivated: true, pageNumber: 1, pageSize: 50 },
  });
  return { items: Array.isArray(data) ? data : data?.data ?? data?.items ?? [] };
};

export const getCustomers = async (params = {}) => {
  const { data } = await axiosInstance.get('/customers', { params });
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

export const getCustomerPolicies = async (customerId, signal, isWithWataniya = true) => {
  const { data } = await axiosInstance.get('/customers/policies', {
    params: { customerId, isWithWataniya },
    signal,
  });
  return data;
};

export const exportCustomerConsumption = async (params) => {
  const { data } = await axiosInstance.get('/integrations/hcms/account-export', {
    params,
    responseType: 'blob',
  });
  return data;
};
