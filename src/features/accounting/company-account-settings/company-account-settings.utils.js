import {
  accountSettingsT,
  settingName,
  settingAccountName,
  accountSettingsMessage,
} from './account-settings-i18n.js';
export const accountId = (account) =>
  account?.accountID ?? account?.accountId ?? account?.id;
export const accountLabel = (account) =>
  [account?.accountCode, settingAccountName(account)]
    .filter(Boolean)
    .join(' — ');
export const settingGroups = [
  {
    key: 'cash',
    get title() {
      return accountSettingsT('accountSettings:labels.cash');
    },
    matches: /cash/i,
  },
  {
    key: 'customers',
    get title() {
      return accountSettingsT('accountSettings:labels.customers');
    },
    matches: /customer|receivable/i,
  },
  {
    key: 'suppliers',
    get title() {
      return accountSettingsT('accountSettings:labels.suppliers');
    },
    matches: /supplier|payable/i,
  },
  {
    key: 'banks',
    get title() {
      return accountSettingsT('accountSettings:labels.banksAndCheques');
    },
    matches: /bank|cheque|check|commercialpaper/i,
  },
  {
    key: 'closing',
    get title() {
      return accountSettingsT(
        'accountSettings:labels.openingBalancesAndClosing'
      );
    },
    matches: /opening|clos[ei]|retained|yearend/i,
  },
  {
    key: 'batches',
    get title() {
      return accountSettingsT('accountSettings:labels.batches');
    },
    matches: /batch/i,
  },
  {
    key: 'other',
    get title() {
      return accountSettingsT('accountSettings:labels.otherSettings');
    },
  },
];
export const groupSettings = (settings) => {
  const groups = settingGroups.map((group) => ({
    ...group,
    settings: [],
  }));
  for (const setting of settings) {
    const group =
      groups.find(({ matches }) => matches?.test(setting.purpose)) ??
      groups.at(-1);
    group.settings.push(setting);
  }
  return groups.filter((group) => group.settings.length);
};
export const accountTypeLabel = (type) =>
  ({
    Asset: accountSettingsT('accountSettings:labels.assets'),
    Liability: accountSettingsT('accountSettings:labels.liabilities'),
    Equity: accountSettingsT('accountSettings:labels.equity'),
    Revenue: accountSettingsT('accountSettings:labels.revenue'),
    Income: accountSettingsT('accountSettings:labels.revenue'),
    Expense: accountSettingsT('accountSettings:labels.expenses'),
  })[type] || type;
export const matchesSetting = (setting, query, selected) =>
  [
    setting.nameAr,
    setting.nameEn,
    settingName(setting),
    setting.purpose,
    setting.accountCode,
    setting.accountName,
    setting.accountNameAr,
    setting.accountNameEn,
    setting.defaultCode,
    accountLabel(selected),
  ].some((value) =>
    String(value ?? '')
      .toLocaleLowerCase('ar')
      .includes(query.trim().toLocaleLowerCase('ar'))
  );
export const selectableAccount = (account) =>
  Number.isSafeInteger(Number(accountId(account))) &&
  Number(accountId(account)) > 0 &&
  account.isActive === true &&
  account.lockedInJournal === false;
export const buildSettingsChanges = (settings, changes) =>
  settings.flatMap((setting) => {
    const selected = Object.hasOwn(changes, setting.purpose)
      ? changes[setting.purpose]
      : undefined;
    if (
      !setting.isEditable ||
      !selected ||
      String(accountId(selected)) === String(setting.accountId)
    )
      return [];
    if (!selectableAccount(selected))
      throw new Error(
        accountSettingsT(
          'accountSettings:labels.selectAnActiveAccountThatIsUnlockedForJournalEntries'
        )
      );
    return [
      {
        purpose: setting.purpose,
        accountId: Number(accountId(selected)),
      },
    ];
  });
export const settingsErrorMessage = (
  error,
  fallback = accountSettingsT(
    'accountSettings:labels.unableToCompleteTheOperation'
  )
) => {
  const data = error?.response?.data;
  if (typeof data === 'string' && data.trim())
    return accountSettingsMessage(data);
  const errors = data?.errors;
  const details =
    errors && typeof errors === 'object'
      ? Object.values(errors)
          .flat()
          .filter((value) => typeof value === 'string')
          .join(accountSettingsT('accountSettings:labels.separator'))
      : '';
  return accountSettingsMessage(
    [data?.detail || data?.message || data?.title, details]
      .filter(Boolean)
      .join(' — ') ||
      error?.message ||
      fallback
  );
};
