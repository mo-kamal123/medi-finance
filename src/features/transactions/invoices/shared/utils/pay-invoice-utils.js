import { transactionsT, transactionName } from '../../../transactions-i18n.js';
// Pay-invoice utilities (schema, constants, payload/option helpers).

import { z } from 'zod';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const PAYMENT_MODE_OPTIONS = [
  {
    value: '1',
    get label() {
      return transactionsT('transactions:labels.cheque');
    },
  },
  {
    value: '3',
    get label() {
      return transactionsT('transactions:labels.bankTransfer');
    },
  },
];

// ---------------------------------------------------------------------------
// Validation schema
// ---------------------------------------------------------------------------

export const payInvoiceSchema = z
  .object({
    get paymentMode() {
      return z.enum(['1', '3'], {
        error: () =>
          transactionsT('transactions:labels.selectChequeOrBankTransfer'),
      });
    },
    get amount() {
      return z
        .union([z.string(), z.number()])
        .refine(
          (value) =>
            value !== '' &&
            value !== null &&
            value !== undefined &&
            Number.isFinite(Number(value)) &&
            Number(value) > 0,
          {
            error: () => transactionsT('transactions:labels.amountIsRequired'),
          }
        );
    },
    get paymentDate() {
      return z.iso.date({
        error: () =>
          transactionsT(
            'transactions:labels.invalidOrIncompleteTransactionDate'
          ),
      });
    },
    dueDate: z.string().optional(),
    bankID: z.string().optional().default(''),
    bankAccountID: z.string().optional().default(''),
    checkNumber: z.string().optional().default(''),
    referenceNumber: z.string().trim().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.paymentMode === '1') {
      if (!z.iso.date().safeParse(data.dueDate).success) {
        ctx.addIssue({
          code: 'custom',
          path: ['dueDate'],
          message: transactionsT(
            'transactions:labels.invalidOrIncompleteDueDate'
          ),
        });
      }
      if (!data.bankID) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['bankID'],
          message: transactionsT('transactions:labels.bankIsRequired'),
        });
      }
      if (!data.bankAccountID) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['bankAccountID'],
          message: transactionsT('transactions:labels.bankAccountIsRequired'),
        });
      }
      if (!data.checkNumber.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['checkNumber'],
          message: transactionsT('transactions:labels.chequeNumberIsRequired'),
        });
      }
    }
    if (data.paymentMode === '3') {
      if (
        !/^[1-9]\d*$/.test(data.bankAccountID) ||
        !Number.isSafeInteger(Number(data.bankAccountID))
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['bankAccountID'],
          message: transactionsT('transactions:labels.bankAccountIsRequired'),
        });
      }
      if (!data.referenceNumber) {
        ctx.addIssue({
          code: 'custom',
          path: ['referenceNumber'],
          message: transactionsT(
            'transactions:labels.referenceNumberIsRequired'
          ),
        });
      }
    }
  });

// ---------------------------------------------------------------------------
// Data helpers
// ---------------------------------------------------------------------------

/**
 * Normalise an API response that may be an array or an object with a `.data` property.
 */
export const normalizeCollection = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  return [];
};

/**
 * Transform the raw form values into the payload expected by the pay-invoice API.
 */
export const buildPaymentPayload = (data) => {
  if (data.paymentMode === '3') {
    return {
      amount: Number(data.amount),
      paymentMode: 'BankTransfer',
      bankAccountID: Number(data.bankAccountID),
      paymentDate: data.paymentDate,
      referenceNumber: data.referenceNumber,
    };
  }
  return {
    amount: Number(data.amount),
    paymentMode: 'Check',
    paymentMethodID: null,
    paymentDate: `${data.paymentDate}T00:00:00`,
    dueDate: `${data.dueDate}T00:00:00`,
    bankID: Number(data.bankID),
    bankAccountID: Number(data.bankAccountID),
    checkNumber: data.checkNumber,
    fromBankAccountID: null,
    toBankAccountID: null,
  };
};

/**
 * Build { value, label } options for bank dropdowns.
 */
export const buildBankOptions = (banks) =>
  banks.map((bank) => ({
    value: String(bank.bankID),
    get label() {
      return (
        transactionName(bank, 'bankName') || bank.bankNameEn || bank.bankCode
      );
    },
  }));

/**
 * Build { value, label } options for bank-account dropdowns.
 */
export const buildBankAccountOptions = (accounts) =>
  accounts.map((account) => ({
    value: String(account.bankAccountID || account.id),
    get label() {
      return (
        account.accountNumberWithBranch ||
        account.accountNumber ||
        account.iban ||
        transactionName(account, 'accountName') ||
        account.accountNameEn ||
        String(account.bankAccountID || account.id)
      );
    },
  }));

/**
 * Build labelled options for the "all accounts" (bank transfer) dropdown,
 * appending the bank name to each label.
 */
export const buildAllBankAccountOptions = (accounts) =>
  accounts.map((account) => ({
    value: String(account.bankAccountID || account.id),
    get label() {
      return `${account.accountNumberWithBranch || account.accountNumber || account.iban || transactionName(account, 'accountName') || account.accountNameEn || String(account.bankAccountID || account.id)} - ${transactionName(account, 'bankName') || account.bankNameEn || ''}`;
    },
  }));

/**
 * Filter bank accounts belonging to a specific bank.
 */
export const filterBankAccounts = (allAccounts, bankId, paymentMode) =>
  paymentMode === '1' && bankId
    ? allAccounts.filter((acc) => String(acc.bankID) === String(bankId))
    : [];
