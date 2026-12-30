import { accountingT } from '../accounting-i18n.js';
import { axiosInstance } from '../../../app/api/axiosInstance';
import {
  buildClosePayload,
  buildYearEndPayload,
  buildReopenPayload,
} from './financial-closings.utils';
const successful = (data) => {
  if (data?.success === false)
    throw Object.assign(
      new Error(
        data.message ||
          accountingT('accounting:labels.unableToCompleteTheClosing')
      ),
      {
        response: {
          data,
        },
      }
    );
  return data;
};
export const getFinancialClosings = async (
  { financialPeriodId, activeOnly = true } = {},
  signal
) => {
  const params = {
    activeOnly,
  };
  if (financialPeriodId !== '' && financialPeriodId != null) {
    if (
      !Number.isSafeInteger(Number(financialPeriodId)) ||
      Number(financialPeriodId) <= 0
    )
      throw new Error(accountingT('accounting:labels.invalidFinancialPeriod'));
    params.financialPeriodId = Number(financialPeriodId);
  }
  const { data } = await axiosInstance.get('/financial-closings', {
    params,
    signal,
  });
  return successful(data);
};
export const closeFinancialPeriod = async (values) => {
  const { data } = await axiosInstance.post(
    '/financial-closings/close',
    buildClosePayload(values)
  );
  return successful(data);
};
export const yearEndClosing = async (values) => {
  const { data } = await axiosInstance.post(
    '/financial-closings/year-end',
    buildYearEndPayload(values)
  );
  return successful(data);
};
export const reopenFinancialClosing = async ({ id, ...values }) => {
  if (!Number.isSafeInteger(Number(id)) || Number(id) <= 0)
    throw new Error(accountingT('accounting:labels.invalidClosingNumber'));
  const { data } = await axiosInstance.post(
    `/financial-closings/${Number(id)}/reopen`,
    buildReopenPayload(values)
  );
  return successful(data);
};
