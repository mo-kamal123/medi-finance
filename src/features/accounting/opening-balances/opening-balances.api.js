import { axiosInstance } from '../../../app/api/axiosInstance';
import { rowsOf, unwrap } from './opening-balances.utils';

const base = '/opening-balance-batches';
const result = (data) => {
  if (data?.success === false)
    throw Object.assign(new Error(data.message || 'تعذر تنفيذ العملية'), {
      response: { data },
    });
  return unwrap(data);
};
export const getOpeningBatches = async (financialPeriodId, signal) => {
  const { data } = await axiosInstance.get(base, {
    params: financialPeriodId ? { financialPeriodId } : {},
    signal,
  });
  return rowsOf(result(data));
};
export const getOpeningBatch = async (id, signal) => {
  const { data } = await axiosInstance.get(
    `${base}/${encodeURIComponent(id)}`,
    { signal }
  );
  return result(data);
};
export const createOpeningBatch = async (payload) => {
  const { data } = await axiosInstance.post(base, payload);
  return result(data);
};
export const runBatchAction = async (id, action) => {
  if (!['validate', 'approve'].includes(action))
    throw new Error('هذه العملية غير متاحة للدفعة');
  const { data } = await axiosInstance.post(
    `${base}/${encodeURIComponent(id)}/${action}`
  );
  // Validation failures can arrive with HTTP 200 and must remain visible.
  if (action === 'validate') return unwrap(data);
  return result(data);
};
export const getFinalAccounts = async (signal) => {
  const { data } = await axiosInstance.get('/accounts/final', { signal });
  return rowsOf(result(data));
};
export const getOpeningBankAccounts = async (signal) => {
  const { data } = await axiosInstance.get('/BankAccounts/list', {
    params: { isActive: true },
    signal,
  });
  return rowsOf(result(data));
};
export const getCustomerOpeningAccounts = async (customerId, signal) => {
  const { data } = await axiosInstance.get(
    `/customers/${encodeURIComponent(customerId)}/accounts`,
    { signal }
  );
  return rowsOf(result(data));
};
export const importBatchAging = async (file, financialPeriodId) => {
  const body = new FormData();
  body.append('File', file);
  body.append('FinancialPeriodId', String(financialPeriodId));
  const { data } = await axiosInstance.post(
    '/opening-balances/batch-aging/import',
    body,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return result(data);
};

// The backend must also enforce one session per company/period atomically.
export const createOpeningSession = async (payload) => {
  if (
    !Number.isSafeInteger(Number(payload.financialPeriodID)) ||
    Number(payload.financialPeriodID) <= 0
  )
    throw new Error('اختر الفترة المالية');
  const sessions = await getOpeningBatches(payload.financialPeriodID);
  if (sessions.length)
    throw new Error(
      'توجد جلسة لهذه الفترة بالفعل. افتح الجلسة الموجودة بدل إنشاء أرصدة مكررة.'
    );
  return createOpeningBatch(payload);
};
