import { userManagementT } from '../user-management/user-management-i18n.js';
import { axiosInstance } from '../../app/api/axiosInstance';
import {
  buildCreateCompanyPayload,
  companyRows,
  unwrapCompanyResponse,
  validateCompanySwitch,
} from './companies.utils';
export const getCompanies = async (signal) => {
  const { data } = await axiosInstance.get('/companies', {
    signal,
  });
  return companyRows(data);
};
export const getCurrentCompany = async (signal) => {
  const { data } = await axiosInstance.get('/companies/current', {
    signal,
  });
  const company = unwrapCompanyResponse(data);
  if (
    !company ||
    Array.isArray(company) ||
    !Number.isSafeInteger(Number(company.companyID)) ||
    Number(company.companyID) <= 0
  )
    throw new Error(
      userManagementT('userManagement:labels.unableToReadTheCurrentCompany')
    );
  return company;
};
export const createCompany = async (values) => {
  const { data } = await axiosInstance.post(
    '/companies',
    buildCreateCompanyPayload(values)
  );
  return unwrapCompanyResponse(data);
};
export const switchCompany = async (companyID) => {
  if (
    !['string', 'number'].includes(typeof companyID) ||
    !Number.isSafeInteger(Number(companyID)) ||
    Number(companyID) <= 0
  )
    throw new Error(
      userManagementT('userManagement:labels.selectAValidCompany')
    );
  const { data } = await axiosInstance.post(
    `/companies/${Number(companyID)}/switch`
  );
  return validateCompanySwitch(data, companyID);
};
