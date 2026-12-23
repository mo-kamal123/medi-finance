import { axiosInstance } from '../../../../../app/api/axiosInstance';

export const getGeneralLedger = async (filters, signal) => {
  const cleanedParams = Object.fromEntries(
    Object.entries(filters || {}).filter(
      ([, value]) => value !== '' && value !== null && value !== undefined
    )
  );

  const { data } = await axiosInstance.get('/general-ledger/report', {
    params: cleanedParams,
    signal,
  });

  if (data?.success === false)
    throw new Error(data.message || 'تعذر تحميل دفتر الأستاذ العام');

  return data;
};

export const getGeneralLedgerExportExcel = async (filters) => {
  const cleanedParams = Object.fromEntries(
    Object.entries(filters || {}).filter(
      ([, value]) => value !== '' && value !== null && value !== undefined
    )
  );

  const { data } = await axiosInstance.get('/general-ledger/export-excel', {
    params: cleanedParams,
    responseType: 'blob',
  });

  return data;
};
