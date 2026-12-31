import { bankingT } from '../../banking-i18n.js';
import { axiosInstance } from '../../../../app/api/axiosInstance';
import {
  getInvoiceByNumber,
  getInvoiceById,
} from '../../../transactions/invoices/shared/api/invoices-api';
import {
  normalizeChequeInvoices,
  getChequeErrorMessage,
} from '../utils/cheque-payload';
import { buildVoidChequePayload } from '../utils/void-cheque';
const extractArray = (data) => {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [];
  const checks = [
    'data',
    'items',
    'list',
    '$values',
    'records',
    'rows',
    'result',
  ];
  for (const key of checks) {
    const val = data[key];
    if (Array.isArray(val)) return val;
    if (val && typeof val === 'object') {
      for (const sub of checks) {
        if (Array.isArray(val[sub])) return val[sub];
      }
    }
  }
  const found = Object.values(data).find(Array.isArray);
  return found || [];
};
export const getAllCheques = async (params) => {
  const { data } = await axiosInstance.get('/cheques', {
    params,
  });
  return extractArray(data);
};
export const getChequeById = async (id) => {
  const { data } = await axiosInstance.get(`/cheques/${id}`);
  return data;
};
export const createCheque = async (payload) => {
  const { data } = await axiosInstance.post('/cheques', payload);
  if (data?.success === false) {
    const error = Object.assign(new Error(), {
      response: {
        data,
      },
    });
    error.message = getChequeErrorMessage(error);
    throw error;
  }
  return data;
};
export const getChequeInvoices = async (params, signal) => {
  const { data } = await axiosInstance.get('/invoices/search', {
    params,
    signal,
  });
  if (data?.success === false) {
    throw Object.assign(
      new Error(
        data.message || bankingT('banking:labels.unableToLoadInvoices')
      ),
      {
        response: {
          data,
        },
      }
    );
  }
  return normalizeChequeInvoices(data, params);
};
export const getBatchInvoiceSummary = async (batchNumber) => {
  const { data } = await axiosInstance.get(
    `/batches/${encodeURIComponent(batchNumber)}/invoice-summary`
  );
  return data;
};
export const updateCheque = async ({ id, ...payload }) => {
  const { data } = await axiosInstance.put(`/cheques/${id}`, payload);
  return data;
};
export const uploadChequeAttachment = async ({ id, file }) => {
  const body = new FormData();
  body.append('Attachment', file);
  const { data } = await axiosInstance.post(
    `/cheques/${encodeURIComponent(id)}/attachment`,
    body,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  );
  if (data?.success === false) {
    throw new Error(
      data.message ||
        bankingT('banking:labels.unableToUploadTheChequeAttachment')
    );
  }
  return data;
};
export const deleteCheque = async (id) => {
  const { data } = await axiosInstance.delete(`/cheques/${id}`);
  return data;
};
export const getChequeStatuses = async (type) => {
  const { data } = await axiosInstance.get('/cheques/statuses', {
    params:
      type !== undefined && type !== null
        ? {
            type,
          }
        : {},
  });
  return extractArray(data);
};
export const updateChequeStatus = async ({ id, ...payload }) => {
  const { data } = await axiosInstance.patch(`/cheques/${id}/status`, payload);
  return data;
};
export const voidCheque = async ({ id, ...values }) => {
  if (!Number.isSafeInteger(Number(id)) || Number(id) <= 0)
    throw new Error(bankingT('banking:labels.invalidChequeNumber'));
  const payload = buildVoidChequePayload(values);
  const { data } = await axiosInstance.post(
    `/cheques/${Number(id)}/void`,
    payload
  );
  if (data?.success === false)
    throw Object.assign(
      new Error(
        data.message || bankingT('banking:labels.unableToVoidTheCheque')
      ),
      {
        response: {
          data,
        },
      }
    );
  return data;
};
export const getChequeBanks = async () => {
  const res = await axiosInstance.get('/Banks', {
    params: {
      pageNumber: 1,
      pageSize: 20,
    },
  });
  return extractArray(res.data);
};
export const getEgyptChequeBanks = async () => {
  const { data } = await axiosInstance.get('/Banks/egypt', {
    params: {
      isActive: true,
    },
  });
  return extractArray(data);
};
export const getChequeCustomers = async () => {
  const { data } = await axiosInstance.get('/customers', {
    params: {
      pageNumber: 1,
      pageSize: 200,
    },
  });
  return extractArray(data);
};
export const getSupplierList = async () => {
  const { data } = await axiosInstance.get('/suppliers', {
    params: {
      pageNumber: 1,
      pageSize: 200,
    },
  });
  return extractArray(data);
};
export const getCurrencies = async () => {
  const { data } = await axiosInstance.get('/currencies');
  return extractArray(data);
};
export { getInvoiceByNumber, getInvoiceById };
