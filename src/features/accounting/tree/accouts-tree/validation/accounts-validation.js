import { accountingT } from '../../../accounting-i18n.js';
import z from 'zod';
export const accountSchema = z.object({
  accountID: z.coerce.number().optional(),
  accountCode: z.string().optional(),
  nameAr: z.string().min(2, {
    error: () => accountingT('accounting:labels.arabicNameIsRequired'),
  }),
  nameEn: z
    .string()
    .trim()
    .refine((value) => value === '' || value.length >= 2, {
      error: () =>
        accountingT(
          'accounting:messages.englishNameMustBeAtLeastTwoCharactersLong'
        ),
    })
    .optional()
    .default(''),
  parentId: z
    .union([z.coerce.number(), z.literal('')])
    .nullable()
    .optional()
    .transform((val) => {
      if (val === '' || val == null || val === 0) return null;
      return val;
    }),
  accountTypeId: z.coerce
    .number({
      error: () => accountingT('accounting:labels.accountTypeIsRequired'),
    })
    .refine((val) => val > 0, {
      error: () => accountingT('accounting:labels.accountTypeIsRequired'),
    }),
  lockedInJournal: z.boolean(),
  isActive: z.boolean(),
});
