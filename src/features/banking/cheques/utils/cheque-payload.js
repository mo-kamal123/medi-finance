import { bankingT, bankingName } from '../../banking-i18n.js';
export const isMoneyAmount = (value) =>
  /^\d+(?:\.\d{1,2})?$/.test(String(value).trim()) &&
  Number.isFinite(Number(value)) &&
  Number(value) > 0;
export const toCents = (value) => Math.round(Number(value) * 100);
export const totalInvoicePayments = (payments) =>
  payments.reduce(
    (sum, row) =>
      sum + (Number.isFinite(Number(row.amount)) ? toCents(row.amount) : 0),
    0
  ) / 100;
const optionalId = (value) =>
  Number.isInteger(Number(value)) && Number(value) > 0 ? Number(value) : null;
export const emptyPaymentCheque = () => ({
  chequeNumber: '',
  chequeDate: '',
  dueDate: '',
  amount: '',
  beneficiaryName: '',
  invoicePayments: [],
});
export const buildPaymentChequesPayload = (data) => ({
  bankId: optionalId(data.bankID),
  bankAccountId: optionalId(data.bankAccountID),
  supplierId: optionalId(data.supplierID),
  voucherDate: data.voucherDate,
  currencyId: optionalId(data.currencyID),
  costCenterId: optionalId(data.costCenterID),
  cheques: data.cheques.map((cheque) => ({
    chequeNumber: cheque.chequeNumber,
    chequeDate: cheque.chequeDate,
    dueDate: cheque.dueDate,
    amount: Number(cheque.amount),
    beneficiaryName: cheque.beneficiaryName,
    ...(cheque.invoicePayments?.length
      ? {
          invoicePayments: cheque.invoicePayments.map((payment) => ({
            invoiceID: Number(payment.invoiceID),
            amount: Number(payment.amount),
          })),
        }
      : {}),
  })),
});
export const buildChequePayload = (data) => {
  const payments = data.invoicePayments ?? [];
  return {
    type: Number(data.chequeType),
    customerID:
      String(data.chequeType) === '0' ? optionalId(data.customerID) : null,
    supplierID:
      String(data.chequeType) === '1' ? optionalId(data.supplierID) : null,
    chequeNumber: data.chequeNumber,
    dueDate: data.dueDate ? `${data.dueDate}T00:00:00` : null,
    receiptDate: data.receiptDate ? `${data.receiptDate}T00:00:00` : null,
    amount: Number(data.amount),
    currencyID: payments.length ? 1 : optionalId(data.currencyID),
    exchangeRate: payments.length ? 1 : Number(data.exchangeRate) || 1,
    bankID: optionalId(data.bankID),
    bankAccountID:
      String(data.chequeType) === '0' ? optionalId(data.bankAccountID) : null,
    collectionAccountID: optionalId(data.collectionAccountID),
    counterAccountID: optionalId(data.counterAccountID),
    costCenterID: optionalId(data.costCenterID),
    underDeliveryAccountID: optionalId(data.underDeliveryAccountID),
    isBearerOnly: Boolean(data.isBearerOnly),
    beneficiaryName: data.beneficiaryName || null,
    branchName: data.branchName || null,
    notes: data.notes || null,
    ...(payments.length
      ? data.invoiceAllocationMode === 'full'
        ? {
            invoices: payments.map((row) => Number(row.invoiceID)),
          }
        : {
            invoicePayments: payments.map((row) => ({
              invoiceID: Number(row.invoiceID),
              amount: Number(row.amount),
            })),
          }
      : {}),
  };
};
export const buildChequeInvoiceQuery = ({
  chequeType,
  invoiceNumber = '',
  pageNumber = 1,
  pageSize = 20,
}) => ({
  chequeType: Number(chequeType),
  searchTerm: invoiceNumber.trim(),
  pageNumber,
  pageSize,
});
export const getChequeInvoiceParty = (invoice, chequeType) => {
  const isReceipt = String(chequeType) === '0';
  const id = optionalId(
    isReceipt
      ? (invoice?.customerID ??
          invoice?.customerId ??
          invoice?.clientID ??
          invoice?.clientId)
      : (invoice?.supplierID ??
          invoice?.supplierId ??
          invoice?.providerID ??
          invoice?.providerId)
  );
  if (!id) return null;
  const name = isReceipt
    ? bankingName(invoice, 'customerName') || bankingName(invoice, 'clientName')
    : bankingName(invoice, 'supplierName') ||
      bankingName(invoice, 'providerName');
  return {
    id,
    name: name || invoice.partyName || String(id),
  };
};
export const getChequeInvoiceSelectionError = (
  payments,
  invoice,
  chequeType
) => {
  const party = getChequeInvoiceParty(invoice, chequeType);
  if (!party)
    return bankingT('banking:labels.unableToIdentifyTheInvoice', {
      value1: bankingT(
        String(chequeType) === '0'
          ? 'banking:labels.customer'
          : 'banking:labels.supplier'
      ),
    });
  if (
    payments.some(
      (row) => getChequeInvoiceParty(row, chequeType)?.id !== party.id
    )
  ) {
    return bankingT('banking:labels.allInvoicesMustBelongToTheSame', {
      value1: bankingT(
        String(chequeType) === '0'
          ? 'banking:labels.customer'
          : 'banking:labels.supplier'
      ),
    });
  }
  return '';
};
export const normalizeChequeInvoices = (response, params) => {
  const data = response?.data ?? response;
  const items = Array.isArray(data)
    ? data
    : (data?.items ?? data?.invoices ?? []);
  const totalCount = Number(
    data?.totalCount ?? response?.totalCount ?? items.length
  );
  return {
    items,
    totalPages: Math.max(
      1,
      Number(
        data?.totalPages ??
          response?.totalPages ??
          Math.ceil(totalCount / params.pageSize)
      )
    ),
    pageNumber: Number(
      data?.pageNumber ?? response?.pageNumber ?? params.pageNumber
    ),
    pageSize: Number(data?.pageSize ?? response?.pageSize ?? params.pageSize),
  };
};
export const findChequeInvoiceByNumber = async (filters, fetchPage) => {
  const number = filters.invoiceNumber.trim();
  if (!number) return null;
  let pageNumber = 1;
  let totalPages = 1;
  do {
    const response = await fetchPage(
      buildChequeInvoiceQuery({
        ...filters,
        invoiceNumber: number,
        pageNumber,
      })
    );
    const invoice = response.items.find(
      (row) =>
        String(row.invoiceNumber ?? '')
          .trim()
          .toLowerCase() === number.toLowerCase()
    );
    if (invoice) return invoice;
    totalPages = response.totalPages;
    pageNumber += 1;
  } while (pageNumber <= totalPages);
  return null;
};
export const getInvoiceRemaining = (invoice) =>
  Number(
    invoice.remainingAmount ??
      Math.max(
        0,
        Number(invoice.netAmount ?? invoice.totalAmount ?? 0) -
          Number(invoice.paidAmount ?? 0)
      )
  );
export const getChequeErrorMessage = (error) => {
  const data = error?.response?.data;
  const validation = data?.errors
    ? Object.values(data.errors)
        .flat()
        .filter((message) => typeof message === 'string')
        .join(bankingT('banking:labels.separator'))
    : '';
  return [
    data?.detail ||
      data?.message ||
      (!validation && data?.title) ||
      error?.message ||
      bankingT('banking:labels.unableToSaveTheCheque'),
    validation,
  ]
    .filter(Boolean)
    .join(' — ');
};
