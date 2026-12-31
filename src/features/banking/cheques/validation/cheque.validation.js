import { bankingT } from '../../banking-i18n.js';
import { z } from 'zod';
import { isMoneyAmount, toCents } from '../utils/cheque-payload.js';
const requiredId = (message) =>
  z
    .string()
    .refine((value) => Number.isInteger(Number(value)) && Number(value) > 0, {
      error: message,
    });
const paymentInvoiceSchema = z.object({
  invoiceID: z.number().int().positive(),
  amount: z.union([z.string(), z.number()]).refine(isMoneyAmount, {
    error: () =>
      bankingT(
        'banking:labels.invoiceAmountMustBePositiveWithAtMostTwoDecimal'
      ),
  }),
  remainingAmount: z.number().optional(),
  availableAmount: z.number().optional(),
  supplierID: z.number().optional(),
});
export const paymentChequesSchema = z
  .object({
    bankID: requiredId(() => bankingT('banking:labels.bankIsRequired')),
    bankAccountID: requiredId(() =>
      bankingT('banking:labels.bankAccountIsRequired')
    ),
    supplierID: requiredId(() => bankingT('banking:labels.selectASupplier')),
    voucherDate: z.iso.date({
      error: () => bankingT('banking:labels.invalidVoucherDate'),
    }),
    currencyID: requiredId(() => bankingT('banking:labels.currencyIsRequired')),
    costCenterID: z.string().optional().default(''),
    cheques: z
      .array(
        z
          .object({
            invoicePayments: z.array(paymentInvoiceSchema).default([]),
            chequeNumber: z
              .string()
              .trim()
              .min(1, {
                error: () => bankingT('banking:labels.chequeNumberIsRequired'),
              }),
            chequeDate: z.iso.date({
              error: () => bankingT('banking:labels.invalidChequeDate'),
            }),
            dueDate: z.iso.date({
              error: () => bankingT('banking:labels.invalidDueDate'),
            }),
            amount: z.union([z.string(), z.number()]).refine(isMoneyAmount, {
              error: () =>
                bankingT(
                  'banking:labels.valueMustBePositiveWithAtMostTwoDecimalPlaces'
                ),
            }),
            beneficiaryName: z
              .string()
              .trim()
              .min(1, {
                error: () =>
                  bankingT('banking:labels.beneficiaryNameIsRequired'),
              }),
          })
          .superRefine((cheque, ctx) => {
            if (cheque.dueDate < cheque.chequeDate) {
              ctx.addIssue({
                code: 'custom',
                path: ['dueDate'],
                message: bankingT(
                  'banking:labels.dueDateMustNotBeBeforeTheChequeDate'
                ),
              });
            }
          })
      )
      .min(1, {
        error: () => bankingT('banking:labels.addAtLeastOneCheque'),
      }),
  })
  .superRefine((data, ctx) => {
    const numbers = new Set();
    const allocated = new Map();
    data.cheques.forEach((cheque) =>
      cheque.invoicePayments.forEach((payment) => {
        allocated.set(
          payment.invoiceID,
          (allocated.get(payment.invoiceID) ?? 0) + toCents(payment.amount)
        );
      })
    );
    data.cheques.forEach((cheque, index) => {
      if (numbers.has(cheque.chequeNumber)) {
        ctx.addIssue({
          code: 'custom',
          path: ['cheques', index, 'chequeNumber'],
          message: bankingT('banking:labels.chequeNumbersMustBeUnique'),
        });
      }
      numbers.add(cheque.chequeNumber);
      const issue = (path, message) =>
        ctx.addIssue({
          code: 'custom',
          path: ['cheques', index, ...path],
          message,
        });
      const payments = cheque.invoicePayments;
      if (payments.length) {
        if (
          new Set(payments.map((payment) => payment.invoiceID)).size !==
          payments.length
        ) {
          issue(
            ['invoicePayments'],
            bankingT('banking:labels.anInvoiceCannotBeAddedTwice')
          );
        }
        if (
          payments.reduce(
            (sum, payment) => sum + toCents(payment.amount),
            0
          ) !== toCents(cheque.amount)
        ) {
          issue(
            ['amount'],
            bankingT(
              'banking:labels.invoiceAllocationsMustEqualTheChequeAmount'
            )
          );
        }
        if (Number(data.currencyID) !== 1)
          issue(
            ['invoicePayments'],
            bankingT('banking:labels.invoicesCanOnlyBeLinkedInEgyptianPounds')
          );
        payments.forEach((payment, paymentIndex) => {
          if (
            payment.supplierID != null &&
            payment.supplierID !== Number(data.supplierID)
          ) {
            issue(
              ['invoicePayments'],
              bankingT('banking:labels.invoicesMustBelongToTheSelectedSupplier')
            );
          }
          const limit = payment.availableAmount ?? payment.remainingAmount;
          if (
            limit != null &&
            allocated.get(payment.invoiceID) > toCents(limit)
          ) {
            issue(
              ['invoicePayments', paymentIndex, 'amount'],
              bankingT(
                'banking:labels.totalInvoiceAllocationsAcrossChequesExceedTheAvailableAmount'
              )
            );
          }
        });
      }
    });
  });
export const chequeSchema = z
  .object({
    chequeType: z.enum(['0', '1'], {
      error: () => bankingT('banking:labels.chequeTypeIsRequired'),
    }),
    customerID: z.string().optional().default(''),
    supplierID: z.string().optional().default(''),
    chequeNumber: z
      .string()
      .trim()
      .min(1, {
        error: () => bankingT('banking:labels.chequeNumberIsRequired'),
      }),
    receiptDate: z.iso.date({
      error: () => bankingT('banking:labels.invalidChequeDate'),
    }),
    dueDate: z.iso.date({
      error: () => bankingT('banking:labels.invalidDueDate'),
    }),
    amount: z.union([z.string(), z.number()]).refine(isMoneyAmount, {
      error: () =>
        bankingT(
          'banking:labels.valueMustBePositiveWithAtMostTwoDecimalPlaces'
        ),
    }),
    currencyID: z.string().optional().default(''),
    exchangeRate: z.coerce.number().optional().default(1),
    bankID: z.string().min(1, {
      error: () => bankingT('banking:labels.bankIsRequired'),
    }),
    bankAccountID: z.string().optional().default(''),
    bankBranchName: z.string().optional().default(''),
    cardNumber: z.string().optional().default(''),
    underDeliveryAccountID: z.string().optional().default(''),
    collectionAccountID: z.string().optional().default(''),
    counterAccountID: z.string().optional().default(''),
    costCenterID: z.string().optional().default(''),
    invoiceAllocationMode: z.enum(['full', 'partial']).default('partial'),
    invoicePayments: z
      .array(
        z.object({
          invoiceID: z.number().int().positive(),
          amount: z.union([z.string(), z.number()]).refine(isMoneyAmount, {
            error: () =>
              bankingT(
                'banking:labels.invoiceAmountMustBePositiveWithAtMostTwoDecimal'
              ),
          }),
          remainingAmount: z.number().optional(),
          availableAmount: z.number().optional(),
          customerID: z.number().optional(),
          supplierID: z.number().optional(),
        })
      )
      .default([]),
    statusID: z.string().optional().default(''),
    isNonCashable: z.boolean().optional().default(false),
    isBearerOnly: z.boolean().optional().default(false),
    hasAttachmentPage: z.boolean().optional().default(false),
    beneficiaryName: z
      .string({
        error: () => bankingT('banking:labels.beneficiaryNameIsRequired'),
      })
      .trim()
      .min(1, {
        error: () => bankingT('banking:labels.beneficiaryNameIsRequired'),
      }),
    branchName: z.string().optional().default(''),
    notes: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.chequeType === '0' && !data.bankAccountID) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['bankAccountID'],
        message: bankingT('banking:labels.bankAccountIsRequired'),
      });
    }
    if (data.chequeType === '0' && !(Number(data.customerID) > 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['customerID'],
        message: bankingT('banking:labels.selectACustomer'),
      });
    }
    if (data.chequeType === '1' && !(Number(data.supplierID) > 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['supplierID'],
        message: bankingT('banking:labels.selectASupplier'),
      });
    }
    const payments = data.invoicePayments;
    const issue = (path, message) =>
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path,
        message,
      });
    if (payments.length) {
      if (
        new Set(payments.map((row) => row.invoiceID)).size !== payments.length
      ) {
        issue(
          ['invoicePayments'],
          bankingT('banking:labels.anInvoiceCannotBeAddedTwice')
        );
      }
      if (
        payments.reduce((sum, row) => sum + toCents(row.amount), 0) !==
        toCents(data.amount)
      ) {
        issue(
          ['amount'],
          bankingT('banking:labels.invoiceAllocationsMustEqualTheChequeAmount')
        );
      }
      if (Number(data.currencyID) !== 1 || data.exchangeRate !== 1) {
        issue(
          ['invoicePayments'],
          bankingT('banking:labels.invoicesCanOnlyBeLinkedInEgyptianPoundsAtAn')
        );
      }
      payments.forEach((row, index) => {
        const limit = row.availableAmount ?? row.remainingAmount;
        if (limit != null && toCents(row.amount) > toCents(limit)) {
          issue(
            ['invoicePayments', index, 'amount'],
            bankingT(
              'banking:labels.amountExceedsTheInvoiceBalanceAvailableAfterPendingCheques'
            )
          );
        }
        if (
          data.invoiceAllocationMode === 'full' &&
          row.remainingAmount != null &&
          toCents(row.amount) !== toCents(row.remainingAmount)
        ) {
          issue(
            ['invoicePayments', index, 'amount'],
            bankingT(
              'banking:labels.selectTheFullInvoiceBalanceOrEnterASpecificAmount'
            )
          );
        }
        const partyID =
          data.chequeType === '0' ? row.customerID : row.supplierID;
        const selectedPartyID =
          data.chequeType === '0' ? data.customerID : data.supplierID;
        if (partyID != null && partyID !== Number(selectedPartyID)) {
          issue(
            ['invoicePayments'],
            bankingT(
              'banking:labels.invoicesMustBelongToTheSelectedCustomerOrSupplier'
            )
          );
        }
      });
    }
    // Date ordering (YYYY-MM-DD strings compare chronologically)
    if (data.receiptDate && data.dueDate && data.dueDate < data.receiptDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dueDate'],
        message: bankingT('banking:labels.dueDateMustNotBeBeforeTheChequeDate'),
      });
    }
  });
export const depositSchema = z.object({
  bankAccountID: z.string().min(1, {
    error: () => bankingT('banking:labels.bankAccountIsRequired'),
  }),
  depositDate: z.string().optional().default(''),
  depositReference: z.string().optional().default(''),
});
export const collectSchema = z.object({
  collectionDate: z.string().optional().default(''),
});
export const returnSchema = z.object({
  returnReason: z.string().min(1, {
    error: () => bankingT('banking:labels.returnReasonIsRequired'),
  }),
  returnDate: z.string().optional().default(''),
});
export const cashSchema = z.object({
  cashDate: z.string().optional().default(''),
});
