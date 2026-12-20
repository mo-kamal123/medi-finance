import { axiosInstance } from '../../../app/api/axiosInstance';
import { buildReportRequest } from './report-catalog';

export const getGeneralAccountReport = async (report, filters, signal) => {
  const { url, params } = buildReportRequest(report, filters);
  const { data } = await axiosInstance.get(url, { params, signal });
  if (data?.success === false)
    throw new Error(data.message || 'تعذر تحميل التقرير');
  return data;
};
