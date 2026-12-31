import { userManagementT } from '../user-management/user-management-i18n.js';
export const unwrapCompanyResponse = (value) => {
  if (value?.success === false)
    throw Object.assign(
      new Error(
        value.message ||
          userManagementT('userManagement:labels.unableToCompleteTheOperation')
      ),
      {
        response: {
          data: value,
        },
      }
    );
  return value?.data != null ? unwrapCompanyResponse(value.data) : value;
};
export const companyRows = (value) => {
  const data = unwrapCompanyResponse(value);
  const rows = Array.isArray(data) ? data : (data?.items ?? data?.companies);
  if (!Array.isArray(rows))
    throw new Error(
      userManagementT('userManagement:labels.unableToReadTheCompanyList')
    );
  return rows;
};
export const companyLabel = (
  company,
  language = 'ar',
  fallback = userManagementT('userManagement:labels.currentCompany')
) =>
  (language === 'en'
    ? company?.nameEn || company?.nameAr
    : company?.nameAr || company?.nameEn) || fallback;
export const normalizedCompanyCode = (value) =>
  String(value ?? '')
    .trim()
    .toUpperCase();
export const buildCreateCompanyPayload = (values, companies = []) => {
  const companyCode = normalizedCompanyCode(values.companyCode);
  const nameAr = String(values.nameAr ?? '').trim();
  const nameEn = String(values.nameEn ?? '').trim();
  if (!companyCode)
    throw new Error(
      userManagementT('userManagement:labels.companyCodeIsRequired')
    );
  if (!nameAr)
    throw new Error(
      userManagementT('userManagement:labels.companyNameInArabicIsRequired')
    );
  if (
    companies.some(
      (company) => normalizedCompanyCode(company.companyCode) === companyCode
    )
  )
    throw new Error(
      userManagementT('userManagement:labels.companyCodeIsAlreadyInUse')
    );
  return {
    companyCode,
    nameAr,
    nameEn,
  };
};
export const filterCompanies = (companies, search) => {
  const query = String(search ?? '')
    .trim()
    .toLocaleLowerCase();
  return companies.filter((company) =>
    [company.companyCode, company.nameAr, company.nameEn].some((value) =>
      String(value ?? '')
        .toLocaleLowerCase()
        .includes(query)
    )
  );
};
export const switchableCompanies = (companies, currentCompanyID) =>
  companies.filter(
    (company) =>
      company.isActive === true &&
      Number.isSafeInteger(Number(company.companyID)) &&
      Number(company.companyID) > 0 &&
      Number(company.companyID) !== Number(currentCompanyID)
  );
export const validateCompanySwitch = (response, requestedCompanyID) => {
  const result = unwrapCompanyResponse(response);
  if (
    typeof result?.token !== 'string' ||
    !result.token ||
    /\s/.test(result.token) ||
    !result.company ||
    !Number.isSafeInteger(Number(result.company.companyID)) ||
    Number(result.company.companyID) <= 0 ||
    Number(result.company.companyID) !== Number(requestedCompanyID) ||
    result.company.isActive === false
  ) {
    throw new Error(
      userManagementT(
        'userManagement:labels.unableToVerifyTheNewCompanySession'
      )
    );
  }
  return result;
};
