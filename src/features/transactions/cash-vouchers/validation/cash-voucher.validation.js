import { transactionsT } from '../../transactions-i18n.js';
import { z } from 'zod';
export const cashVoucherDetailSchema = z.object({
  get partyID() {
    return z.string().min(1, {
      error: () => transactionsT('transactions:labels.partyIsRequired'),
    });
  },
  partyName: z.string().optional().default(''),
  get amount() {
    return z
      .union([z.string(), z.number()])
      .refine(
        (value) =>
          value !== '' &&
          value !== null &&
          value !== undefined &&
          !Number.isNaN(Number(value)) &&
          Number(value) > 0,
        {
          error: () => transactionsT('transactions:labels.amountIsRequired'),
        }
      );
  },
  notes: z.string().optional().default(''),
});
export const cashVoucherSchema = z
  .object({
    isReceipt: z.boolean(),
    get date() {
      return z.string().min(1, {
        error: () => transactionsT('transactions:labels.voucherDateIsRequired'),
      });
    },
    paymentModeId: z.coerce.number(),
    statusId: z.string().optional().default(''),
    bankId: z.string().optional().default(''),
    bankAccountId: z.string().optional().default(''),
    checkNumber: z.string().optional().default(''),
    receiptDate: z.string().optional().default(''),
    dueDate: z.string().optional().default(''),
    costCenterId: z.string().optional().default(''),
    invoiceNumber: z.string().optional().default(''),
    get details() {
      return z.array(cashVoucherDetailSchema).min(1, {
        error: () => transactionsT('transactions:labels.addAtLeastOneRow'),
      });
    },
  })
  .superRefine((data, ctx) => {
    if (data.paymentModeId === 1) {
      if (!data.bankId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['bankId'],
          message: transactionsT('transactions:labels.bankIsRequired'),
        });
      }
      if (!data.bankAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['bankAccountId'],
          message: transactionsT('transactions:labels.bankAccountIsRequired'),
        });
      }
      if (!data.checkNumber) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['checkNumber'],
          message: transactionsT('transactions:labels.chequeNumberIsRequired'),
        });
      }
    }
    if (data.paymentModeId === 2) {
      if (!data.costCenterId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['costCenterId'],
          message: transactionsT('transactions:labels.costCenterIsRequired'),
        });
      }
    }
    if (data.paymentModeId === 3) {
      if (!data.bankId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['bankId'],
          message: transactionsT('transactions:labels.bankIsRequired'),
        });
      }
      if (!data.bankAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['bankAccountId'],
          message: transactionsT('transactions:labels.bankAccountIsRequired'),
        });
      }
    }
  });
