import { accountingT } from '../../../accounting-i18n.js';
import z from 'zod';
export const costSchema = z.object({
  costCenterID: z.coerce.number().optional(),
  ccCode: z.string().min(1, {
    error: () => accountingT('accounting:labels.costCenterCodeIsRequired'),
  }),
  nameAr: z.string().min(2, {
    error: () => accountingT('accounting:labels.arabicNameIsRequired2'),
  }),
  nameEn: z.string().min(2, {
    error: () => accountingT('accounting:labels.englishNameIsRequired'),
  }),
  parentID: z
    .union([z.coerce.number(), z.literal('')])
    .optional()
    .transform((val) => {
      if (val === '' || val === 0) return null;
      return val;
    }),
  isActive: z.boolean(),
  isFinal: z.boolean(),
  user: z.string().min(1, {
    error: () => accountingT('accounting:labels.usernameIsRequired'),
  }),
});
