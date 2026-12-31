import { userManagementT } from '../user-management-i18n.js';
import { z } from 'zod';
import { toEnglishDigits } from '../../../shared/utils/formatters.js';
const normalizePhone = (value) => toEnglishDigits(value).replace(/[ -]/g, '');
export const createUserSchema = (
  roles,
  user,
  { allowCompanySelection = false, companies = [] } = {}
) =>
  z
    .object({
      firstName: z
        .string()
        .trim()
        .min(1, {
          error: () =>
            userManagementT('userManagement:labels.enterTheFirstName'),
        }),
      lastName: z.string().trim(),
      mobileNumber: z
        .string()
        .trim()
        .min(1, {
          error: () =>
            userManagementT('userManagement:labels.enterThePhoneNumber'),
        })
        .refine(
          (value) =>
            value === user?.mobileNumber?.trim() ||
            /^\+?[0-9]{7,15}$/.test(normalizePhone(value)),
          {
            error: () =>
              userManagementT(
                'userManagement:labels.enterAValidPhoneNumberWith7To15Digits'
              ),
          }
        )
        .transform((value) =>
          value === user?.mobileNumber?.trim()
            ? user.mobileNumber
            : normalizePhone(value)
        ),
      roleId: z
        .string()
        .refine((value) => roles.some((role) => String(role.id) === value), {
          error: () =>
            userManagementT('userManagement:labels.selectARoleForTheUser'),
        })
        .transform(Number),
      ...(allowCompanySelection && !user
        ? {
            companyID: z
              .union([z.string(), z.number()])
              .optional()
              .refine(
                (value) =>
                  value == null ||
                  value === '' ||
                  (Number.isSafeInteger(Number(value)) &&
                    Number(value) > 0 &&
                    companies.some(
                      (company) =>
                        company.isActive === true &&
                        Number(company.companyID) === Number(value)
                    )),
                {
                  error: () =>
                    userManagementT(
                      'userManagement:labels.selectAnActiveCompanyFromTheList'
                    ),
                }
              )
              .transform((value) =>
                value == null || value === '' ? undefined : Number(value)
              ),
          }
        : {}),
      ...(user
        ? {
            isActive: z.boolean(),
          }
        : {
            password: z
              .string()
              .min(8, {
                error: () =>
                  userManagementT(
                    'userManagement:labels.enterAPasswordWithAtLeast8Characters'
                  ),
              })
              .refine((value) => Boolean(value.trim()), {
                error: () =>
                  userManagementT('userManagement:labels.enterAValidPassword'),
              }),
            confirmPassword: z.string().min(1, {
              error: () =>
                userManagementT('userManagement:labels.enterThePasswordAgain'),
            }),
          }),
    })
    .refine(
      (values) =>
        user ||
        !values.confirmPassword ||
        values.password === values.confirmPassword,
      {
        path: ['confirmPassword'],
        error: () =>
          userManagementT('userManagement:labels.passwordsDoNotMatch'),
      }
    );
