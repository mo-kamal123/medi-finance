import { transactionsT } from '../../../transactions-i18n.js';
// Invoice Zod validation schemas.

import { z } from 'zod';
const detailNumber = (minValue, message) =>
  z
    .union([z.string(), z.number()])
    .refine(
      (value) =>
        value !== '' &&
        value !== null &&
        value !== undefined &&
        !Number.isNaN(Number(value)) &&
        Number(value) >= minValue,
      {
        error: message,
      }
    );
export const invoiceTaxSchema = z.object({
  get taxID() {
    return z
      .union([z.string(), z.number()])
      .refine(
        (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0,
        {
          error: () => transactionsT('transactions:labels.selectTaxType'),
        }
      );
  },
  get rate() {
    return z
      .union([z.string(), z.number()])
      .refine(
        (value) =>
          value !== '' &&
          Number.isFinite(Number(value)) &&
          Number(value) >= 0 &&
          Number(value) <= 100,
        {
          error: () =>
            transactionsT('transactions:labels.taxRateMustBeBetween0And100'),
        }
      );
  },
  isAdded: z.boolean(),
});
export const invoiceDetailSchema = z.object({
  invoiceDetailID: z.coerce.number().optional(),
  get productServiceID() {
    return z
      .union([z.string(), z.number()])
      .refine(
        (value) =>
          value !== '' &&
          value !== null &&
          value !== undefined &&
          Number(value) >= 1,
        {
          error: () => transactionsT('transactions:labels.serviceIsRequired'),
        }
      );
  },
  get quantity() {
    return detailNumber(1, () =>
      transactionsT('transactions:labels.quantityMustBeAtLeast1')
    );
  },
  get unitPrice() {
    return detailNumber(0, () =>
      transactionsT('transactions:labels.unitPriceIsRequired')
    );
  },
  get discountPercentage() {
    return detailNumber(0, () =>
      transactionsT('transactions:labels.discountRateCannotBeNegative')
    );
  },
  get taxPercentage() {
    return detailNumber(0, () =>
      transactionsT('transactions:labels.taxRateCannotBeNegative')
    );
  },
  isTaxable: z.boolean().optional(),
});
export const invoiceSchema = z
  .object({
    get invoiceNumber() {
      return z.string().min(1, {
        error: () =>
          transactionsT('transactions:labels.invoiceNumberIsRequired'),
      });
    },
    descriptionAr: z.string().optional(),
    get invoiceDate() {
      return z.string().min(1, {
        error: () => transactionsT('transactions:labels.invoiceDateIsRequired'),
      });
    },
    get dueDate() {
      return z.string().min(1, {
        error: () => transactionsT('transactions:labels.dueDateIsRequired'),
      });
    },
    get invoiceTypeID() {
      return z.string().min(1, {
        error: () => transactionsT('transactions:labels.invoiceTypeIsRequired'),
      });
    },
    customerID: z.string().optional(),
    customerAccountCode: z.string().optional(),
    supplierID: z.string().optional(),
    taxAmount: z.coerce.number(),
    taxes: z.array(invoiceTaxSchema).optional(),
    get discountAmount() {
      return z.coerce.number().min(0, {
        error: () =>
          transactionsT('transactions:labels.discountAmountCannotBeNegative'),
      });
    },
    get statusId() {
      return z.string().min(1, {
        error: () => transactionsT('transactions:labels.statusIsRequired'),
      });
    },
    get details() {
      return z.array(invoiceDetailSchema).min(1, {
        error: () => transactionsT('transactions:labels.addAtLeastOneRow'),
      });
    },
  })
  .superRefine((data, ctx) => {
    if (data.invoiceDate && data.dueDate && data.dueDate < data.invoiceDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: transactionsT(
          'transactions:labels.theDueDateCannotBeBeforeTheIssueDate'
        ),
        path: ['dueDate'],
      });
    }
    if (!data.customerID && !data.customerAccountCode && !data.supplierID) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: transactionsT('transactions:labels.selectACustomerOrSupplier'),
        path: ['customerID'],
      });
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: transactionsT('transactions:labels.selectTheCustomerAccount'),
        path: ['customerAccountCode'],
      });
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: transactionsT('transactions:labels.selectACustomerOrSupplier'),
        path: ['supplierID'],
      });
    }
  });
