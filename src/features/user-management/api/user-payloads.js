import { userManagementT } from '../user-management-i18n.js';
// Only user creation can optionally target a company. Ordinary creation omits
// the field entirely, letting the backend use the authenticated user's company.
export const buildCreateUserPayload = (
  values,
  allowCompanySelection = false
) => {
  const { firstName, lastName, mobileNumber, password } = values;
  const roleId = Number(values.roleId);
  if (!Number.isSafeInteger(roleId) || roleId <= 0)
    throw new Error(
      userManagementT('userManagement:labels.selectAValidRoleForTheUser')
    );
  const payload = {
    firstName,
    lastName,
    mobileNumber,
    password,
    roleId,
  };
  if (
    allowCompanySelection &&
    values.companyID != null &&
    values.companyID !== ''
  ) {
    const companyID = Number(values.companyID);
    if (!Number.isSafeInteger(companyID) || companyID <= 0)
      throw new Error(
        userManagementT('userManagement:labels.selectAValidCompany')
      );
    payload.companyID = companyID;
  }
  return payload;
};
export const buildUpdateUserPayload = (values) => {
  const { firstName, lastName, mobileNumber, isActive } = values;
  return {
    firstName,
    lastName,
    mobileNumber,
    roleId: Number(values.roleId),
    isActive,
  };
};
