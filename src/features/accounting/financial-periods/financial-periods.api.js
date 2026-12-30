import { accountingT } from '../accounting-i18n.js';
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
    throw new Error(accountingT('accounting:labels.invalidFinancialPeriodId'));
  return `/financial-periods/${Number(id)}`;
};
export const getFinancialPeriods = async (searchName = '', signal) => {
  const { data } = await axiosInstance.get('/financial-periods', {
    params: searchName
      ? {
          searchName,
        }
      : {},
    signal,
  });
  return financialPeriodRows(data);
};
export const getFinancialPeriod = async (id, signal) => {
  const { data } = await axiosInstance.get(periodPath(id), {
    signal,
  });
  const result = unwrapPeriodResponse(data);
  const period = result?.financialPeriod ?? result?.period ?? result;
  if (!period || typeof period !== 'object' || Array.isArray(period))
    throw new Error(
      accountingT('accounting:labels.unableToReadFinancialPeriodDetails')
    );
  if (
    financialPeriodId(period) != null &&
    Number(financialPeriodId(period)) !== Number(id)
  )
    throw new Error(
      accountingT('accounting:labels.periodDataDoesNotMatchTheRequest')
    );
  return {
    ...period,
    financialPeriodID: Number(id),
  };
};
export const saveFinancialPeriod = async ({ id, payload }) => {
  const { data } =
    id != null
      ? await axiosInstance.put(periodPath(id), payload)
      : await axiosInstance.post('/financial-periods', payload);
  return unwrapPeriodResponse(data);
};
export const changeFinancialPeriodState = async ({ id, action }) => {
  if (!['close', 'reopen'].includes(action))
    throw new Error(accountingT('accounting:labels.invalidAction'));
  const { data } = await axiosInstance.post(`${periodPath(id)}/${action}`);
  return unwrapPeriodResponse(data);
};
export const resolveFinancialPeriod = async (value, signal) => {
  const date = financialDate(value);
  const { data } = await axiosInstance.get('/financial-periods/resolve', {
    params: {
      date,
    },
    signal,
  });
  return resolvedPeriod(data, date);
};
