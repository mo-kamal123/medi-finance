import { bankingT } from '../../banking-i18n.js';
import { z } from 'zod';
import {
  normalizeIban,
  isValidEgyptianIban,
} from '../../../../shared/lib/iban.js';
const optionalIban = z.union([
  z.literal(''),
  z
    .string()
    .trim()
    .transform((value) => normalizeIban(value))
    .refine((value) => /^EG[0-9]{2}[A-Z0-9]{25}$/.test(value), {
      error: () => bankingT('banking:labels.invalidIban'),
    })
    .refine(isValidEgyptianIban, {
      error: () => bankingT('banking:labels.invalidIban'),
    }),
  z.null(),
  z.undefined(),
]);
const nonNegativeAmount = z
  .union([z.string(), z.number()])
  .optional()
  .refine(
    (value) => value === undefined || value === '' || Number(value) >= 0,
    {
      error: () => bankingT('banking:labels.negativeNumbersAreNotAllowed'),
    }
  );
export const bankAccountSchema = z.object({
  accountNumber: z
    .string()
    .trim()
    .min(1, {
      error: () => bankingT('banking:labels.accountNumberIsRequired'),
    })
    .regex(/^[0-9]+$/, {
      error: () =>
        bankingT('banking:labels.accountNumberMustContainDigitsOnly'),
    }),
  branch: z.string().trim().optional().default(''),
  iban: optionalIban,
  accountNameAr: z.string().optional(),
  accountNameEn: z.string().optional(),
  currencyID: z
    .string()
    .or(z.number())
    .refine((val) => Number(val) > 0, {
      error: () => bankingT('banking:labels.currencyIsRequired'),
    }),
  openingBalance: nonNegativeAmount,
  accountKind: z.coerce
    .number({
      error: () => bankingT('banking:labels.selectAccountType'),
    })
    .int({
      error: () => bankingT('banking:labels.selectAccountType'),
    })
    .positive({
      error: () => bankingT('banking:labels.selectAccountType'),
    }),
  isActive: z.boolean().default(true),
  isDefault: z.boolean().default(false),
});
export const createBankAccountSchema = bankAccountSchema.extend({
  accountType: z.coerce
    .number()
    .int()
    .positive({
      error: () => bankingT('banking:labels.accountTypeIsRequired'),
    }),
  isOpeningBalanceDebit: z.boolean().default(true),
});
