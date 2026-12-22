import { axiosInstance } from '../../../app/api/axiosInstance';
import {
  financialDate,
  financialPeriodId,
  financialPeriodRows,
  resolvedPeriod,
  unwrapPeriodResponse,
} from './financial-periods.utils';

const periodPath = (id) => {
  if (!Number.isSafeInteger(Number(id)) || Number(id) <= 0)
    throw new Error('معرف الفترة المالية غير صحيح');
  return `/financial-periods/${Number(id)}`;
};

export const getFinancialPeriods = async (searchName = '', signal) => {
  const { data } = await axiosInstance.get('/financial-periods', {
    params: searchName ? { searchName } : {},
    signal,
  });
  return financialPeriodRows(data);
};
export const getFinancialPeriod = async (id, signal) => {
  const { data } = await axiosInstance.get(periodPath(id), { signal });
  const result = unwrapPeriodResponse(data);
  const period = result?.financialPeriod ?? result?.period ?? result;
  if (!period || typeof period !== 'object' || Array.isArray(period))
    throw new Error('تعذر قراءة تفاصيل الفترة المالية');
  if (
    financialPeriodId(period) != null &&
    Number(financialPeriodId(period)) !== Number(id)
  )
    throw new Error('بيانات الفترة لا تطابق الطلب');
  return { ...period, financialPeriodID: Number(id) };
};
export const saveFinancialPeriod = async ({ id, payload }) => {
  const { data } =
    id != null
      ? await axiosInstance.put(periodPath(id), payload)
      : await axiosInstance.post('/financial-periods', payload);
  return unwrapPeriodResponse(data);
};
export const changeFinancialPeriodState = async ({ id, action }) => {
  if (!['close', 'reopen'].includes(action)) throw new Error('إجراء غير صحيح');
  const { data } = await axiosInstance.post(`${periodPath(id)}/${action}`);
  return unwrapPeriodResponse(data);
};
export const resolveFinancialPeriod = async (value, signal) => {
  const date = financialDate(value);
  const { data } = await axiosInstance.get('/financial-periods/resolve', {
    params: { date },
    signal,
  });
  return resolvedPeriod(data, date);
};
// Resolve again at submission, so changing a date or closing a period cannot
// leave an old selected ID in an operational request.
export const withResolvedFinancialPeriod = async (
  payload,
  dateField,
  periodField = 'financialPeriodID'
) => {
  const period = await resolveFinancialPeriod(payload[dateField]);
  const {
    financialPeriodID: _id,
    financialPeriodId: _camelId,
    financialPeriod: _period,
    ...body
  } = payload;
  return { ...body, [periodField]: period.financialPeriodID };
};
