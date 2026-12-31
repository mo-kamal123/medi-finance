import {
  transactionsT,
  transactionName,
  transactionLabel,
} from '../../../transactions-i18n.js';
// Form ↔ API mapping helpers.

export const createEmptyDetail = () => ({
  productServiceID: '',
  quantity: '1',
  unitPrice: '',
  discountPercentage: '0',
  taxPercentage: '0',
  isTaxable: true,
});
export const INVOICE_STATUS_OPTIONS = [
  {
    value: '0',
    get label() {
      return transactionsT('transactions:labels.draft');
    },
  },
  {
    value: '1',
    get label() {
      return transactionsT('transactions:labels.posted');
    },
  },
  {
    value: '2',
    get label() {
      return transactionsT('transactions:labels.paid503');
    },
  },
  {
    value: '3',
    get label() {
      return transactionsT('transactions:labels.overdue');
    },
  },
];
const getStatusOptionValue = (status) =>
  String(status?.id ?? status?.statusId ?? status?.value ?? '');
const getStatusOptionLabel = (status) =>
  status?.nameAr ?? status?.name ?? status?.nameEn ?? status?.label ?? '';
export const resolveInvoiceStatusId = (invoice, statuses = []) => {
  if (invoice?.statusId !== undefined && invoice?.statusId !== null) {
    return String(invoice.statusId);
  }
  const statusText = String(invoice?.status ?? '').trim();
  if (!statusText) return '0';
  const fromApi = statuses.find((option) =>
    [
      option.nameAr,
      option.nameEn,
      option.name,
      option.label,
      getStatusOptionValue(option),
    ].some(
      (value) =>
        String(value ?? '')
          .trim()
          .toLowerCase() === statusText.toLowerCase()
    )
  );
  if (fromApi) return getStatusOptionValue(fromApi);
  const fallbackIds = {
    مسودة: '0',
    draft: '0',
    مرحل: '1',
    posted: '1',
    مدفوعة: '2',
    paid: '2',
    متأخرة: '3',
    overdue: '3',
  };
  if (fallbackIds[statusText.toLowerCase()])
    return fallbackIds[statusText.toLowerCase()];
  return '0';
};
export const getInvoiceStatusName = (statusId, statuses = []) => {
  const fromApi = statuses.find(
    (option) => getStatusOptionValue(option) === String(statusId)
  );
  if (fromApi)
    return transactionLabel(
      transactionName(fromApi) || getStatusOptionLabel(fromApi)
    );
  const fromFallback = INVOICE_STATUS_OPTIONS.find(
    (option) => option.value === String(statusId)
  );
  return fromFallback?.label || transactionsT('transactions:labels.draft');
};
export const getTodayDateInputValue = () => {
  const today = new Date();
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');
};
export const defaultValues = {
  invoiceNumber: '',
  descriptionAr: '',
  invoiceDate: getTodayDateInputValue(),
  dueDate: getTodayDateInputValue(),
  invoiceTypeID: '',
  customerID: '',
  customerAccountCode: '',
  supplierID: '',
  taxAmount: 0,
  taxes: [],
  discountAmount: 0,
  statusId: '0',
  details: [createEmptyDetail()],
};
export const toDateInputValue = (value) => {
  if (!value) return '';
  return String(value).split('T')[0];
};
export const mapInvoiceTaxes = (taxes = []) =>
  taxes.map((tax) => ({
    taxID: String(tax.taxID),
    rate: String(tax.rate ?? 0),
    isAdded: tax.isAdded ?? tax.taxType !== 'Withholding',
  }));
export const buildInvoiceTaxesPayload = (taxes = []) =>
  taxes.map((tax) => ({
    taxID: Number(tax.taxID),
    rate: Number(tax.rate),
    isAdded: tax.isAdded,
  }));
const mapDetailToForm = (item) => ({
  ...(item.invoiceDetailID
    ? {
        invoiceDetailID: item.invoiceDetailID,
      }
    : {}),
  isTaxable: item.isTaxable ?? true,
  productServiceID: item.productServiceID ? String(item.productServiceID) : '',
  quantity:
    item.quantity !== undefined && item.quantity !== null
      ? String(item.quantity)
      : '1',
  unitPrice:
    item.unitPrice !== undefined && item.unitPrice !== null
      ? String(item.unitPrice)
      : '',
  discountPercentage:
    item.discountPercentage !== undefined && item.discountPercentage !== null
      ? String(item.discountPercentage)
      : '0',
  taxPercentage:
    item.taxPercentage !== undefined && item.taxPercentage !== null
      ? String(item.taxPercentage)
      : '0',
});
export const mapInvoiceToFormValues = (invoice, statuses = []) => {
  if (!invoice || Object.keys(invoice).length === 0) {
    return defaultValues;
  }
  const sourceDetails =
    invoice.details?.length > 0
      ? invoice.details
      : invoice.invoiceDetails?.length > 0
        ? invoice.invoiceDetails
        : [];
  return {
    invoiceNumber: invoice.invoiceNumber || '',
    descriptionAr: invoice.descriptionAr ?? invoice.description ?? '',
    invoiceDate: toDateInputValue(invoice.invoiceDate),
    dueDate: toDateInputValue(invoice.dueDate),
    invoiceTypeID: invoice.invoiceTypeID ? String(invoice.invoiceTypeID) : '',
    customerID: invoice.customerID ? String(invoice.customerID) : '',
    supplierID: invoice.supplierID ? String(invoice.supplierID) : '',
    taxAmount: invoice.taxAmount ?? 0,
    taxes: mapInvoiceTaxes(invoice.taxes),
    discountAmount: invoice.discountAmount ?? 0,
    statusId: resolveInvoiceStatusId(invoice, statuses),
    details:
      sourceDetails.length > 0
        ? sourceDetails.map(mapDetailToForm)
        : [createEmptyDetail()],
  };
};
export const buildInvoicePayload = (
  data,
  { isEditMode = false, useInvoiceTaxes = true } = {}
) => ({
  invoiceNumber: data.invoiceNumber,
  descriptionAr: data.descriptionAr ?? '',
  invoiceDate: new Date(data.invoiceDate).toISOString(),
  dueDate: new Date(data.dueDate).toISOString(),
  invoiceTypeID: Number(data.invoiceTypeID),
  ...(data.customerAccountCode
    ? {
        customerAccountCode: data.customerAccountCode,
      }
    : {
        customerID: data.customerID ? Number(data.customerID) : null,
      }),
  supplierID: data.supplierID ? Number(data.supplierID) : null,
  ...(useInvoiceTaxes
    ? {
        taxes: buildInvoiceTaxesPayload(data.taxes),
      }
    : {
        taxAmount: Number(data.taxAmount),
      }),
  discountAmount: Number(data.discountAmount),
  statusId: Number(data.statusId),
  details: data.details.map((item) => {
    const detail = {
      productServiceID: Number(item.productServiceID),
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
      discountPercentage: Number(item.discountPercentage),
      ...(useInvoiceTaxes
        ? {
            isTaxable: item.isTaxable ?? true,
          }
        : {
            taxPercentage: Number(item.taxPercentage),
          }),
    };
    if (isEditMode && item.invoiceDetailID) {
      detail.invoiceDetailID = Number(item.invoiceDetailID);
    }
    return detail;
  }),
});
