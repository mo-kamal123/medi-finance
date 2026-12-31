import {
  transactionName,
  transactionLabel,
} from '../../../transactions-i18n.js';
// Invoice form pure utilities (calculations, status options).

export const getDefaultInvoiceTypeId = (invoiceTypes, invoiceType) => {
  const labels =
    invoiceType === 'customer'
      ? ['فاتورة مبيعات', 'مبيعات']
      : invoiceType === 'supplier'
        ? ['فاتورة مشتريات', 'مشتريات']
        : [];
  for (const label of labels) {
    const match = invoiceTypes?.find((type) =>
      [type.nameAr, type.invoiceTypeNameAr].some(
        (name) => String(name ?? '').trim() === label
      )
    );
    if (match?.invoiceTypeID != null) return String(match.invoiceTypeID);
  }
  return '';
};

/**
 * Calculate the gross total for a single detail row (quantity × unitPrice).
 */
export const calculateRowTotal = (quantity, unitPrice) => {
  const qty = Number(quantity) || 0;
  const price = Number(unitPrice) || 0;
  return qty * price;
};

/** Apply the configured percentages only to rows whose tax switch is enabled. */
export const applyInvoiceTaxes = (details = [], taxes = []) => {
  const taxableAmount = details.reduce(
    (sum, detail) =>
      sum +
      (detail.isTaxable
        ? calculateRowTotal(detail.quantity, detail.unitPrice) *
          (1 - (Number(detail.discountPercentage) || 0) / 100)
        : 0),
    0
  );
  const signedRates = taxes.map((tax) => {
    if (!tax.taxID) return 0;
    return (Number(tax.rate) || 0) * (tax.isAdded ? 1 : -1);
  });
  const taxPercentage = signedRates.reduce((sum, rate) => sum + rate, 0);
  const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
  const taxAmounts = signedRates.map((rate) =>
    round((taxableAmount * rate) / 100)
  );
  const taxedDetails = details.map((detail) => ({
    ...detail,
    taxPercentage: detail.isTaxable ? String(taxPercentage) : '0',
  }));
  return {
    details: taxedDetails,
    taxAmounts,
    taxAmount: round(taxAmounts.reduce((sum, amount) => sum + amount, 0)),
  };
};

/**
 * Aggregate totals across all watched detail rows plus header-level
 * discount and tax amounts. Returns { totalAmount, totalDiscounts, netAmount }.
 */
export const calculateTotals = (details, discountAmount, taxAmount) => {
  const safeDetails = details || [];
  const totalAmount = safeDetails.reduce((sum, item) => {
    return sum + calculateRowTotal(item?.quantity, item?.unitPrice);
  }, 0);
  const detailsDiscounts = safeDetails.reduce((sum, item) => {
    const qty = Number(item?.quantity) || 0;
    const price = Number(item?.unitPrice) || 0;
    const pct = Number(item?.discountPercentage) || 0;
    return sum + (qty * price * pct) / 100;
  }, 0);
  const headerDiscount = Number(discountAmount) || 0;
  const totalDiscounts = detailsDiscounts + headerDiscount;
  const tax = Number(taxAmount) || 0;
  const netAmount = Math.max(totalAmount - totalDiscounts + tax, 0);
  return {
    totalAmount,
    totalDiscounts,
    netAmount,
  };
};

/**
 * Map raw API status objects (or fall back to the hardcoded list) into
 * { value, label } options suitable for a <select>.
 */
export const buildStatusOptions = (apiStatuses, fallbackOptions) => {
  if (apiStatuses && apiStatuses.length > 0) {
    return apiStatuses.map((status) => ({
      value: String(status.id ?? status.statusId),
      label: transactionLabel(transactionName(status)),
    }));
  }
  return fallbackOptions;
};
