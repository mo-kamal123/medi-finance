import { bankingT } from '../../banking-i18n.js';
import { z } from 'zod';
export const transferSchema = z
  .object({
    transferDate: z.string().date({
      error: () =>
        bankingT('banking:labels.transferDateIsRequiredAndMustBeValid'),
    }),
    transferType: z.enum(['internal', 'external'], {
      error: () => bankingT('banking:labels.transferTypeIsRequired'),
    }),
    fromAccountID: z.string().min(1, {
      error: () => bankingT('banking:labels.sourceAccountIsRequired'),
    }),
    toBankID: z.string().optional(),
    toAccountID: z.string().optional(),
    partyType: z.enum(['customer', 'supplier']).optional(),
    partyID: z.string().optional(),
    amount: z.union([z.string(), z.number()]).refine((val) => Number(val) > 0, {
      error: () => bankingT('banking:labels.amountMustBeGreaterThanZero'),
    }),
    notes: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.transferType === 'internal') {
      if (!data.toBankID) {
        ctx.addIssue({
          code: 'custom',
          path: ['toBankID'],
          message: bankingT('banking:labels.destinationBankIsRequired'),
        });
      }
      if (!data.toAccountID) {
        ctx.addIssue({
          code: 'custom',
          path: ['toAccountID'],
          message: bankingT('banking:labels.destinationAccountIsRequired'),
        });
      }
    }
    if (data.transferType === 'external' && !data.partyID) {
      ctx.addIssue({
        code: 'custom',
        path: ['partyID'],
        message: bankingT('banking:labels.partyIsRequired'),
      });
    }
  });
