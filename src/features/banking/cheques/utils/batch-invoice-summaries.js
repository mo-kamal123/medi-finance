import { bankingT } from '../../banking-i18n.js';
export const normalizeBatchInvoiceSummary = (response, batchNumber) => {
  const summary = response?.data ?? response;
  const amount = Number(summary?.netAmount);
  const supplierID = Number(summary?.supplierID);
  const invoiceID = Number(summary?.invoiceID);
  if (
    response?.success === false ||
    typeof summary?.supplierName !== 'string' ||
    !summary.supplierName.trim() ||
    !Number.isInteger(invoiceID) ||
    invoiceID <= 0 ||
    typeof summary.invoiceNumber !== 'string' ||
    !summary.invoiceNumber.trim() ||
    summary.netAmount == null ||
    summary.netAmount === '' ||
    !Number.isFinite(amount) ||
    amount < 0
  ) {
    throw new Error(
      bankingT('banking:labels.unableToFindTheBatchInvoiceSummary')
    );
  }
  return {
    batchNumber,
    supplierID:
      Number.isInteger(supplierID) && supplierID > 0 ? supplierID : null,
    supplierName: summary.supplierName.trim(),
    invoiceID,
    invoiceNumber: summary.invoiceNumber.trim(),
    netAmount: amount,
  };
};
export const getBatchInvoiceSelectionError = (batches, summary) => {
  if (batches.some((batch) => batch.invoiceID === summary.invoiceID)) {
    return bankingT('banking:labels.thisInvoiceHasAlreadyBeenAdded');
  }
  if (
    batches.some((batch) =>
      batch.supplierID && summary.supplierID
        ? batch.supplierID !== summary.supplierID
        : batch.supplierName !== summary.supplierName
    )
  ) {
    return bankingT('banking:labels.chequeInvoicesMustBelongToTheSameSupplier');
  }
  return '';
};
export const totalBatchInvoiceAmount = (batches) =>
  batches.reduce(
    (total, batch) => total + Math.round(batch.netAmount * 100),
    0
  ) / 100;
