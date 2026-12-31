import { transactionsT } from '../../transactions-i18n.js';
import { z } from 'zod';
import { calculateJournalEntryBalance } from '../utils/journal-entry-balance.js';

/**
 * Validates each detail row:
 * - accountID is required
 * - at least one of debitAmount/creditAmount must be filled
 */
const detailSchema = z
  .object({
    rowKey: z.string(),
    journalEntryDetailID: z.any().optional(),
    invoiceNumber: z.string().optional().default(''),
    get accountID() {
      return z.string().min(1, {
        error: () => transactionsT('transactions:labels.accountIsRequired'),
      });
    },
    accountCode: z.string().optional().default(''),
    accountNameAr: z.string().optional().default(''),
    costCenterID: z.string().optional().default(''),
    costCenterCode: z.string().optional().default(''),
    costCenterNameAr: z.string().optional().default(''),
    customerID: z.string().optional().default(''),
    get customerPolicyID() {
      return z
        .string()
        .optional()
        .default('')
        .refine(
          (value) =>
            value === '' ||
            (Number.isSafeInteger(Number(value)) && Number(value) > 0),
          {
            error: () =>
              transactionsT('transactions:labels.invalidCustomerPolicy'),
          }
        );
    },
    supplierID: z.string().optional().default(''),
    customerNameAr: z.string().optional().default(''),
    supplierNameAr: z.string().optional().default(''),
    recordDate: z.string().optional().default(''),
    documentNumber: z.string().optional().default(''),
    debitAmount: z.string().optional().default(''),
    creditAmount: z.string().optional().default(''),
    description: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (
      data.customerPolicyID &&
      (!Number.isSafeInteger(Number(data.customerID)) ||
        Number(data.customerID) <= 0 ||
        data.supplierID)
    )
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: transactionsT(
          'transactions:labels.aCustomerPolicyMustBeLinkedToACustomerOnly'
        ),
        path: ['customerPolicyID'],
      });
    if (!data.debitAmount && !data.creditAmount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: transactionsT('transactions:labels.enterADebitOrCreditAmount'),
        path: ['debitAmount'],
      });
    }
  });

/**
 * Main journal entry schema:
 * - entryDate and journalType are required; financial period is resolved by date
 * - totalDebit must equal totalCredit (balanced entry)
 */
export const journalEntrySchema = z
  .object({
    get entryDate() {
      return z.string().min(1, {
        error: () => transactionsT('transactions:labels.dateIsRequired'),
      });
    },
    get journalType() {
      return z.string().min(1, {
        error: () => transactionsT('transactions:labels.entryTypeIsRequired'),
      });
    },
    description: z.string().optional().default(''),
    referenceNumber: z.string().optional().default(''),
    get statusID() {
      return z.string().min(1, {
        error: () => transactionsT('transactions:labels.statusIsRequired'),
      });
    },
    currencyID: z.string().optional().default(''),
    exchangeRate: z.string().optional().default(''),
    get details() {
      return z.array(detailSchema).min(1, {
        error: () => transactionsT('transactions:labels.addAtLeastOneRow'),
      });
    },
  })
  .superRefine((data, ctx) => {
    if (!calculateJournalEntryBalance(data.details).isBalanced) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: transactionsT(
          'transactions:labels.totalDebitMustEqualTotalCredit'
        ),
        path: ['balance'],
      });
    }
  });
