import { transactionsT } from '../../transactions-i18n.js';
import { z } from 'zod';
import { invoiceTaxSchema } from '../shared/validation/invoice.validation.js';
import {
  mapInvoiceTaxes,
  buildInvoiceTaxesPayload,
} from '../shared/utils/mapInvoiceToFormValues.js';
import { applyInvoiceTaxes } from '../shared/utils/invoice-form-utils.js';
export const GENERAL_INVOICE_TYPE_ID = 8;
export const emptyGeneralDetail = () => ({
  accountID: '',
  amount: '',
  isTaxable: true,
  descriptionAr: '',
});
const positiveId = z
  .union([z.string(), z.number()])
  .refine((value) => Number.isSafeInteger(Number(value)) && Number(value) > 0, {
    error: () => transactionsT('transactions:labels.selectAValidValue'),
  });
const numeric = z.union([z.string(), z.number()]);
export const generalInvoiceSchema = z
  .object({
    get invoiceNumber() {
      return z
        .string()
        .trim()
        .min(1, {
          error: () =>
            transactionsT('transactions:labels.invoiceNumberIsRequired'),
        });
    },
    get invoiceDate() {
      return z.iso.date({
        error: () => transactionsT('transactions:labels.invalidInvoiceDate'),
      });
    },
    get paymentSource() {
      return z.enum(['Cash', 'Bank'], {
        error: () => transactionsT('transactions:labels.selectPaymentSource'),
      });
    },
    bankAccountID: z.union([z.string(), z.number()]).nullable().optional(),
    referenceNumber: z.string().trim(),
    descriptionAr: z.string().trim(),
    taxes: z.array(invoiceTaxSchema).default([]),
    get details() {
      return z
        .array(
          z.object({
            accountID: positiveId,
            get amount() {
              return numeric.refine(
                (value) => Number.isFinite(Number(value)) && Number(value) > 0,
                {
                  error: () =>
                    transactionsT(
                      'transactions:labels.amountMustBeGreaterThanZero'
                    ),
                }
              );
            },
            isTaxable: z.boolean(),
            descriptionAr: z.string().trim(),
          })
        )
        .min(1, {
          error: () => transactionsT('transactions:labels.addAtLeastOneItem'),
        });
    },
  })
  .superRefine((data, ctx) => {
    if (
      data.paymentSource === 'Bank' &&
      !positiveId.safeParse(data.bankAccountID).success
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['bankAccountID'],
        message: transactionsT('transactions:labels.bankAccountIsRequired'),
      });
    }
  });
export const generalInvoiceDefaults = (invoice = {}) => {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const details = invoice.details ?? invoice.invoiceDetails ?? [];
  return {
    invoiceNumber: invoice.invoiceNumber ?? '',
    invoiceDate: invoice.invoiceDate?.split('T')[0] ?? today,
    paymentSource: invoice.paymentSource ?? 'Cash',
    bankAccountID: String(invoice.bankAccountID ?? ''),
    referenceNumber: invoice.referenceNumber ?? '',
    descriptionAr: invoice.descriptionAr ?? '',
    taxes: mapInvoiceTaxes(invoice.taxes),
    details: details.length
      ? details.map((row) => ({
          accountID: String(row.accountID ?? ''),
          amount: String(row.amount ?? ''),
          isTaxable: row.isTaxable ?? true,
          descriptionAr: row.descriptionAr ?? '',
        }))
      : [emptyGeneralDetail()],
  };
};
export const buildGeneralInvoicePayload = (data) => ({
  invoiceNumber: data.invoiceNumber,
  invoiceDate: `${data.invoiceDate}T00:00:00`,
  invoiceTypeID: GENERAL_INVOICE_TYPE_ID,
  paymentSource: data.paymentSource,
  bankAccountID:
    data.paymentSource === 'Bank' ? Number(data.bankAccountID) : null,
  referenceNumber: data.referenceNumber,
  descriptionAr: data.descriptionAr,
  taxes: buildInvoiceTaxesPayload(data.taxes),
  details: data.details.map((row) => ({
    accountID: Number(row.accountID),
    amount: Number(row.amount),
    isTaxable: row.isTaxable,
    descriptionAr: row.descriptionAr,
  })),
});
export const calculateGeneralInvoiceTotals = (details = [], taxes = []) => {
  const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
  const totalAmount = round(
    details.reduce((sum, row) => sum + (Number(row.amount) || 0), 0)
  );
  const { taxAmount, taxAmounts } = applyInvoiceTaxes(
    details.map((row) => ({
      ...row,
      quantity: 1,
      unitPrice: row.amount,
    })),
    taxes
  );
  return {
    totalAmount,
    taxAmounts,
    taxAmount,
    totalDiscounts: 0,
    netAmount: round(totalAmount + taxAmount),
  };
};
