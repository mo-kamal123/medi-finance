import { bankingT } from '../../banking-i18n.js';
import { z } from 'zod';
const optionalTrimmedString = (schema) =>
  z.preprocess(
    (value) => (typeof value === 'string' ? value.trim() : value),
    z.union([z.literal(''), schema, z.null(), z.undefined()])
  );
const optionalEmail = optionalTrimmedString(
  z.string().email({
    error: () => bankingT('banking:labels.invalidEmailAddress'),
  })
);
const optionalHotline = optionalTrimmedString(
  z.string().regex(/^[0-9]{3,6}$/, {
    error: () => bankingT('banking:labels.hotlineMustContain3To6DigitsOnly'),
  })
);
const optionalSwift = optionalTrimmedString(
  z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9]{8}([A-Za-z0-9]{3})?$/, {
      error: () => bankingT('banking:labels.codeMustBe8Or11CharactersLong'),
    })
);
const optionalWebsite = optionalTrimmedString(
  z
    .string()
    .trim()
    .refine(
      (value) => {
        try {
          const url = new URL(
            value.includes('://') ? value : `https://${value}`
          );
          return /^https?:$/i.test(url.protocol);
        } catch {
          return false;
        }
      },
      {
        error: () => bankingT('banking:labels.invalidWebsite'),
      }
    )
);
const optionalEnglishName = optionalTrimmedString(
  z
    .string()
    .trim()
    .regex(/^[A-Za-z\s.'-]+$/, {
      error: () =>
        bankingT('banking:labels.englishNameMustContainEnglishLettersOnly'),
    })
);
export const bankSchema = z.object({
  bankCode: z
    .string()
    .trim()
    .min(1, {
      error: () => bankingT('banking:labels.bankCodeIsRequired'),
    }),
  bankNameAr: z
    .string()
    .trim()
    .min(1, {
      error: () => bankingT('banking:labels.bankNameInArabicIsRequired'),
    })
    .regex(/^[\u0600-\u06FF\s]+$/, {
      error: () =>
        bankingT('banking:labels.arabicNameMustContainArabicLettersOnly'),
    }),
  bankNameEn: optionalEnglishName,
  swiftCode: optionalSwift,
  phone: optionalHotline,
  email: optionalEmail,
  website: optionalWebsite,
  addressAr: z.string().optional(),
  addressEn: z.string().optional(),
  isActive: z.boolean().default(true),
});
