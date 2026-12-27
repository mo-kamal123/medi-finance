export const accountId = (account) =>
  account?.accountID ?? account?.accountId ?? account?.id;
export const accountLabel = (account) =>
  [
    account?.accountCode,
    account?.nameAr || account?.accountName || account?.nameEn,
  ]
    .filter(Boolean)
    .join(' — ');

export const settingGroups = [
  { key: 'cash', title: 'الصندوق', matches: /cash/i },
  { key: 'customers', title: 'العملاء', matches: /customer|receivable/i },
  { key: 'suppliers', title: 'الموردون', matches: /supplier|payable/i },
  {
    key: 'banks',
    title: 'البنوك والشيكات',
    matches: /bank|cheque|check|commercialpaper/i,
  },
  {
    key: 'closing',
    title: 'الأرصدة الافتتاحية والإقفال',
    matches: /opening|clos[ei]|retained|yearend/i,
  },
  { key: 'batches', title: 'الباتشات', matches: /batch/i },
  { key: 'other', title: 'إعدادات أخرى' },
];

export const groupSettings = (settings) => {
  const groups = settingGroups.map((group) => ({ ...group, settings: [] }));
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
    Asset: 'الأصول',
    Liability: 'الالتزامات',
    Equity: 'حقوق الملكية',
    Revenue: 'الإيرادات',
    Income: 'الإيرادات',
    Expense: 'المصروفات',
  })[type] || type;

export const matchesSetting = (setting, query, selected) =>
  [
    setting.nameAr,
    setting.purpose,
    setting.accountCode,
    setting.accountName,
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
      throw new Error('اختر حسابًا نشطًا وغير مقفل في القيود');
    return [
      { purpose: setting.purpose, accountId: Number(accountId(selected)) },
    ];
  });

export const settingsErrorMessage = (
  error,
  fallback = 'تعذر تنفيذ العملية'
) => {
  const data = error?.response?.data;
  if (typeof data === 'string' && data.trim()) return data;
  const errors = data?.errors;
  const details =
    errors && typeof errors === 'object'
      ? Object.values(errors)
          .flat()
          .filter((value) => typeof value === 'string')
          .join('، ')
      : '';
  return (
    [data?.detail || data?.message || data?.title, details]
      .filter(Boolean)
      .join(' — ') ||
    error?.message ||
    fallback
  );
};
