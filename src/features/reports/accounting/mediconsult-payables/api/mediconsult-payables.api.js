import { accountingReportsT } from '../../accounting-reports-i18n.js';
import { axiosInstance } from '../../../../../app/api/axiosInstance';
export const getMediconsultPayablesLookup = async (lookup, signal) => {
  const { data } = await axiosInstance.get(`/lookups/${lookup}`, {
    signal,
  });
  if (!Array.isArray(data)) {
    throw new Error(
      accountingReportsT(
        'accountingReports:labels.unableToReadPayablesFilterOptions'
      )
    );
  }
  return data
    .filter((item) => item != null)
    .map((item) => {
      if (typeof item === 'string')
        return {
          value: item,
          label: item,
        };
      const value = item.id ?? item.value ?? item.name ?? item.nameAr;
      const label = item.nameAr ?? item.name ?? value;
      return {
        value: String(value ?? ''),
        label: String(label ?? ''),
        labelAr: item.nameAr,
        labelEn: item.nameEn,
      };
    })
    .filter(({ value }) => value !== '');
};
export const getMediconsultPayables = async (
  pageNumber,
  pageSize,
  filters,
  signal
) => {
  const params = Object.fromEntries(
    Object.entries(filters)
      .map(([key, value]) => [key, value.trim()])
      .filter(([, value]) => value !== '')
  );
  if (params.FromDate) params.FromDate += 'T00:00:00';
  if (params.ToDate) params.ToDate += 'T23:59:59.999';
  if (params.SupplierId) params.SupplierId = Number(params.SupplierId);
  const { data } = await axiosInstance.get('/reports/mediconsult-payables', {
    params: {
      ...params,
      PageNumber: pageNumber,
      PageSize: pageSize,
    },
    signal,
  });
  if (!Array.isArray(data?.data)) {
    throw new Error(
      accountingReportsT(
        'accountingReports:labels.unableToReadTheMediconsultPayablesReport'
      )
    );
  }
  return data;
};
