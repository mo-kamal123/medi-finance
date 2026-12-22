import { withResolvedFinancialPeriod } from '../../../accounting/financial-periods/financial-periods.api';
import { axiosInstance } from '../../../../app/api/axiosInstance';
import { normalizeJournalEntriesResponse } from '../utils/journal-entry.utils';

export const getJournalEntries = async (params = {}) => {
  const requestParams = {
    pageNumber: 1,
    pageSize: 100,
    ...params,
  };

  Object.keys(requestParams).forEach((key) => {
    if (
      requestParams[key] === '' ||
      requestParams[key] === null ||
      requestParams[key] === undefined
    ) {
      delete requestParams[key];
    }
  });

  const { data } = await axiosInstance.get('/journal-entries', {
    params: requestParams,
  });
  return normalizeJournalEntriesResponse(data);
};

export const getJournalEntryById = async (id) => {
  const { data } = await axiosInstance.get(`/journal-entries/${id}`);
  return data;
};

export const getJournalEntryStatuses = async () => {
  const { data } = await axiosInstance.get('/journal-entries/statuses');
  return data;
};

export const createJournalEntry = async (payload) => {
  const resolved = await withResolvedFinancialPeriod(payload, 'entryDate');
  const { data } = await axiosInstance.post('/journal-entries', resolved);
  return data;
};

export const updateJournalEntry = async ({ id, ...payload }) => {
  const resolved = await withResolvedFinancialPeriod(payload, 'entryDate');
  const { data } = await axiosInstance.put(`/journal-entries/${id}`, resolved);
  return data;
};

export const postJournalEntry = async ({ id, postedBy }) => {
  const { data } = await axiosInstance.post(`/journal-entries/${id}/post`, {
    postedBy,
  });
  return data;
};

export const postBulkJournalEntries = async (payload) => {
  const { data } = await axiosInstance.post(
    '/journal-entries/post-bulk',
    payload
  );
  if (data?.success === false) {
    throw new Error(data.message || 'تعذر ترحيل القيود');
  }
  return data;
};

export const reverseJournalEntry = async ({ id, reversedBy }) => {
  const { data } = await axiosInstance.post(`/journal-entries/${id}/reverse`, {
    reversedBy,
  });
  return data;
};

export const getBatchSummary = async (batchNumber) => {
  const { data } = await axiosInstance.get(`/batches/${batchNumber}/summary`);
  return data;
};

export const permanentlyDeleteJournalEntry = async (id) => {
  const { data } = await axiosInstance.delete(
    `/journal-entries/${id}/permanent`
  );
  if (data?.success === false) {
    throw new Error(data.message || 'تعذر حذف القيد اليومي');
  }
  return data;
};
