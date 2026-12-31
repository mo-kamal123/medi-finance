import { accountSettingsT } from './account-settings-i18n.js';
import { axiosInstance } from '../../../app/api/axiosInstance';
import { accountId, selectableAccount } from './company-account-settings.utils';
const unwrap = (data) => data?.data ?? data;
const successful = (data) => {
  if (data?.success === false)
    throw Object.assign(
      new Error(
        data.message ||
          accountSettingsT(
            'accountSettings:labels.unableToCompleteTheOperation'
          )
      ),
      {
        response: {
          data,
        },
      }
    );
  return data;
};
const rows = (data) => {
  const value = unwrap(data);
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  throw new Error(
    accountSettingsT('accountSettings:labels.unableToReadTheAccountList')
  );
};
export const getCompanyAccountSettings = async (signal) => {
  const { data } = await axiosInstance.get('/company-account-settings', {
    signal,
  });
  const result = successful(unwrap(successful(data)));
  if (!Array.isArray(result?.settings))
    throw new Error(
      accountSettingsT('accountSettings:labels.unableToReadAccountingSettings')
    );
  return result;
};
export const saveCompanyAccountSettings = async (changes) => {
  if (!Array.isArray(changes) || !changes.length)
    throw new Error(
      accountSettingsT('accountSettings:labels.thereAreNoChangesToSave')
    );
  const body = changes.map(({ purpose, accountId: id }) => {
    if (
      typeof purpose !== 'string' ||
      !purpose ||
      !Number.isSafeInteger(Number(id)) ||
      Number(id) <= 0
    )
      throw new Error(
        accountSettingsT(
          'accountSettings:labels.invalidSettingOrAccountDetails'
        )
      );
    return {
      purpose,
      accountId: Number(id),
    };
  });
  const { data } = await axiosInstance.put('/company-account-settings', body);
  const result = successful(unwrap(successful(data)));
  if (result?.success !== true)
    throw new Error(
      accountSettingsT(
        'accountSettings:labels.unableToConfirmThatSettingsWereSaved'
      )
    );
  return result;
};
export const searchSettingAccounts = async (
  searchText,
  accountType,
  signal
) => {
  const { data } = await axiosInstance.get('/accounts/search', {
    params: {
      searchText,
      isActive: true,
      ...(accountType
        ? {
            accountType,
          }
        : {}),
    },
    signal,
  });
  return rows(successful(data)).filter(selectableAccount);
};
export const validateSettingAccount = async (candidate, setting) => {
  const id = Number(accountId(candidate));
  if (!Number.isSafeInteger(id) || id <= 0)
    throw new Error(accountSettingsT('accountSettings:labels.invalidAccount'));
  const { data } = await axiosInstance.get(`/accounts/${id}`);
  const account = unwrap(successful(data));
  if (Number(accountId(account)) !== id || !selectableAccount(account))
    throw new Error(
      accountSettingsT(
        'accountSettings:labels.theAccountMustBeActiveAndUnlockedForJournalEntries'
      )
    );
  if (!setting.allowParent) {
    if (account.hasChildren === true || account.children?.length > 0)
      throw new Error(
        accountSettingsT(
          'accountSettings:labels.thisSettingRequiresAPostingAccountWithNoChildren'
        )
      );
    const { data: children } = await axiosInstance.get(
      `/accounts/${id}/children`
    );
    if (rows(successful(children)).length > 0)
      throw new Error(
        accountSettingsT(
          'accountSettings:labels.thisSettingRequiresAPostingAccountWithNoChildren'
        )
      );
  }
  return account;
};
