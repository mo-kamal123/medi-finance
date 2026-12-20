import { axiosInstance } from '../../../../../app/api/axiosInstance';

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== '' && value !== null && value !== undefined
    )
  );

export const getBankChequesReport = async (filters = {}) => {
  const { fromDate, toDate, ...rest } = filters;
  const { data } = await axiosInstance.get('/bank-reports/cheques', {
    params: cleanParams({
      ...rest,
      startDate: fromDate ?? rest.startDate,
      endDate: toDate ?? rest.endDate,
    }),
  });
  return data;
};

export const getBankChequesReportExportExcel = async (params = {}) => {
  const { fromDate, toDate, ...rest } = params;
  const { data } = await axiosInstance.get(
    '/bank-reports/cheques/export-excel',
    {
      params: cleanParams({
        ...rest,
        startDate: fromDate ?? rest.startDate,
        endDate: toDate ?? rest.endDate,
      }),
      responseType: 'blob',
    }
  );
  return data;
};

export const getVoidedChequesReport = async (filters = {}) => {
  const { bankId, fromDate, toDate, pageNumber, pageSize } = filters;
  const { data } = await axiosInstance.get('/bank-reports/voided-cheques', {
    params: cleanParams({ bankId, fromDate, toDate, pageNumber, pageSize }),
  });
  if (data?.success === false)
    throw new Error(data.message || 'تعذر تحميل الشيكات الملغاة');
  return data;
};
