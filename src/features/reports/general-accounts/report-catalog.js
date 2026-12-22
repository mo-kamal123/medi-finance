const dates = ['fromDate', 'toDate'];
const accounting = ['accountId', 'financialPeriodId', 'costCenterId', ...dates];
const journal = [
  'journalEntryNumber',
  'referenceNumber',
  'journalType',
  'status',
  'accountId',
  'financialPeriodId',
  ...dates,
];
const trialBalance = [
  'financialPeriodId',
  ...dates,
  'costCenterId',
  'filterByCostCenter',
  'fromLevel',
  'toLevel',
  'postedOnly',
  'includeHeaderAccounts',
];
const detailedBalance = [
  ...trialBalance,
  'accountFrom',
  'accountTo',
  'parentAccountId',
  'accountLevel',
  'includeOpeningBalance',
  'showAccountsWithoutTransactions',
];

export const reportBooleanFields = [
  'filterByCostCenter',
  'postedOnly',
  'includeOpeningBalance',
  'showAccountsWithoutTransactions',
  'includeHeaderAccounts',
  'isPosted',
  'isReversed',
  'activeOnly',
  'isActive',
];
export const reportDecimalFields = [
  'minAmount',
  'maxAmount',
  'minRemainingAmount',
  'maxRemainingAmount',
  'availableAmount',
];
export const reportNumberFields = [
  'accountId',
  'cashAccountId',
  'parentAccountId',
  'financialPeriodId',
  'costCenterId',
  'accountLevel',
  'fromLevel',
  'toLevel',
  'customerId',
  'customerPolicyId',
  'supplierId',
  'currencyId',
  'bankId',
  'bankAccountId',
  'invoiceId',
  'taxId',
  'governorateId',
];

// One navigation entry per report. Related views are filters within that report.
export const generalAccountReports = [
  {
    id: 'trial-balance',
    title: 'ميزان المراجعة',
    resource: 'TrialBalance',
    existing: true,
    endpoint: '/reports/trial-balance',
    fields: detailedBalance,
    primaryFields: ['financialPeriodId', 'fromDate', 'toDate'],
    modeLabel: 'نوع الميزان',
    modeField: 'viewMode',
    defaultMode: 'Summary',
    modes: [
      { value: 'Summary', label: 'مختصر' },
      { value: 'Detailed', label: 'تفصيلي' },
      { value: 'Balances', label: 'أرصدة الحسابات', fields: trialBalance },
    ],
    defaults: {
      postedOnly: true,
      includeHeaderAccounts: true,
      includeOpeningBalance: true,
      showAccountsWithoutTransactions: true,
    },
  },
  {
    id: 'detailed-trial-balance',
    title: 'ميزان المراجعة التفصيلي',
    resource: 'TrialBalance',
    existing: true,
    endpoint: '/reports/trial-balance',
    fields: detailedBalance,
    primaryFields: ['financialPeriodId', 'fromDate', 'toDate'],
    fixedParams: { viewMode: 'Detailed' },
    defaults: {
      postedOnly: true,
      includeHeaderAccounts: true,
      includeOpeningBalance: true,
      showAccountsWithoutTransactions: true,
    },
  },
  {
    id: 'general-ledger',
    title: 'الأستاذ العام',
    resource: 'GeneralLedger',
    existing: true,
    endpoint: '/general-ledger/report',
    fields: [
      ...accounting,
      'customerId',
      'customerPolicyId',
      'supplierId',
      'currencyId',
      'partyType',
      'sourceType',
    ],
    paramNames: { customerPolicyId: 'customerPolicyID' },
    modeField: 'viewMode',
    defaultMode: 'Transactions',
    modes: [
      { value: 'Transactions', label: 'حركات الأستاذ العام' },
      {
        value: 'Statement',
        label: 'كشف حساب الأستاذ',
        required: ['accountId'],
      },
      { value: 'Balances', label: 'أرصدة الأستاذ' },
    ],
  },
  {
    id: 'journal-movements',
    title: 'القيود اليومية',
    resource: 'Journal',
    endpoint: '/journal-entries',
    fields: journal,
    primaryFields: ['fromDate', 'toDate', 'date', 'financialPeriodId'],
    paginated: true,
    modeField: 'viewMode',
    defaultMode: 'General',
    modes: [
      { value: 'General', label: 'عام' },
      {
        value: 'Daily',
        label: 'يوم محدد',
        fields: ['date', ...journal.filter((field) => !dates.includes(field))],
        required: ['date'],
      },
      {
        value: 'Periodic',
        label: 'فترة مالية',
        fields: journal.filter((field) => !dates.includes(field)),
        required: ['financialPeriodId'],
      },
      {
        value: 'Posted',
        label: 'القيود المرحلة',
        fields: journal.filter((field) => field !== 'status'),
      },
      {
        value: 'Draft',
        label: 'القيود المسودة',
        fields: journal.filter((field) => field !== 'status'),
      },
      { value: '', label: 'استعلام القيود' },
    ],
  },
  {
    id: 'cost-center-ledger',
    title: 'تقرير مراكز التكلفة',
    resource: 'GeneralLedger',
    endpoint: '/reports/cost-centers/{costCenterId}/ledger',
    fields: ['costCenterId', 'financialPeriodId', ...dates],
    primaryFields: ['costCenterId', 'financialPeriodId'],
    required: ['costCenterId'],
    modeField: 'reportType',
    defaultMode: 'Ledger',
    modes: [
      { value: 'Ledger', label: 'الأستاذ' },
      {
        value: 'ProfitLoss',
        label: 'الأرباح والخسائر',
        endpoint: '/reports/cost-centers/{costCenterId}/profit-loss',
      },
      {
        value: 'TrialBalance',
        label: 'ميزان المراجعة',
        endpoint: '/reports/cost-centers/{costCenterId}/trial-balance',
        fields: ['costCenterId', 'financialPeriodId'],
      },
    ],
  },
  {
    id: 'opening-balances-report',
    title: 'الأرصدة الافتتاحية',
    resource: 'OpeningBalances',
    endpoint: '/opening-balances/report',
    fields: ['financialPeriodId', 'accountId', 'isPosted', 'isReversed'],
    primaryFields: ['financialPeriodId', 'accountId'],
  },
  {
    id: 'closing-report',
    title: 'تقارير الإقفال',
    primaryFields: ['financialPeriodId'],
    resource: 'TrialBalance',
    endpoint: '/reports/trial-balance/closing-report',
    fields: [
      'financialPeriodId',
      'costCenterId',
      'filterByCostCenter',
      'postedOnly',
      'includeHeaderAccounts',
    ],
    required: ['financialPeriodId'],
    defaults: {
      postedOnly: true,
      includeHeaderAccounts: false,
      activeOnly: false,
    },
    modeField: 'reportType',
    defaultMode: 'Report',
    modes: [
      { value: 'Report', label: 'تقرير الإقفال' },
      {
        value: 'History',
        label: 'الإقفالات المنفذة وسجل إعادة الفتح',
        required: [],
        endpoint: '/financial-closings',
        fields: ['financialPeriodId', 'activeOnly'],
      },
    ],
  },
  {
    id: 'balance-sheet',
    title: 'قائمة المركز المالي',
    endpoint: '/reports/balance-sheet',
    resource: 'BalanceSheet',
    existing: true,
  },
  {
    id: 'income-statement',
    title: 'قائمة الدخل',
    endpoint: '/reports/income-statement',
    resource: 'IncomeStatement',
    existing: true,
  },
  {
    id: 'financial-cash-flow',
    title: 'قائمة التدفقات النقدية',
    endpoint: '/reports/cash-flow',
    resource: 'BankCashFlow',
    fields: ['cashAccountId', 'financialPeriodId', ...dates],
    primaryFields: ['financialPeriodId', ...dates],
  },
  {
    id: 'equity-changes',
    title: 'قائمة التغير في حقوق الملكية',
    endpoint: '/reports/equity-changes',
    resource: 'BalanceSheet',
    fields: ['financialPeriodId', ...dates],
    primaryFields: ['financialPeriodId'],
    required: ['financialPeriodId'],
  },
  {
    id: 'financial-reports',
    title: 'فهرس التقارير المالية',
    endpoint: '/dashboard/financial-reports',
    resource: 'BalanceSheet',
    fields: [],
  },
];

// Old bookmarks open the corresponding view inside its parent report.
export const reportRouteAliases = [
  { id: 'account-balances', reportId: 'trial-balance', mode: 'Balances' },
  {
    id: 'ledger-account-statement',
    reportId: 'general-ledger',
    mode: 'Statement',
  },
  { id: 'ledger-balances', reportId: 'general-ledger', mode: 'Balances' },
  { id: 'general-journal', reportId: 'journal-movements', mode: 'General' },
  { id: 'daily-journal', reportId: 'journal-movements', mode: 'Daily' },
  { id: 'periodic-journal', reportId: 'journal-movements', mode: 'Periodic' },
  { id: 'posted-entries', reportId: 'journal-movements', mode: 'Posted' },
  { id: 'unposted-entries', reportId: 'journal-movements', mode: 'Draft' },
  { id: 'journal-inquiry', reportId: 'journal-movements', mode: '' },
];

export const reportFieldLabels = {
  accountId: 'الحساب',
  cashAccountId: 'الحساب النقدي',
  financialPeriodId: 'الفترة المالية',
  costCenterId: 'مركز التكلفة',
  fromDate: 'من تاريخ',
  toDate: 'إلى تاريخ',
  date: 'التاريخ',
  journalEntryNumber: 'رقم القيد',
  referenceNumber: 'الرقم المرجعي',
  journalType: 'نوع القيد',
  status: 'الحالة',
  parentAccountId: 'الحساب الرئيسي',
  accountFrom: 'من كود حساب',
  accountTo: 'إلى كود حساب',
  accountLevel: 'مستوى الحساب',
  fromLevel: 'من مستوى',
  toLevel: 'إلى مستوى',
  filterByCostCenter: 'التصفية بمركز التكلفة',
  postedOnly: 'القيود المرحلة فقط',
  includeOpeningBalance: 'تضمين الرصيد الافتتاحي',
  showAccountsWithoutTransactions: 'عرض الحسابات بدون حركات',
  includeHeaderAccounts: 'تضمين الحسابات الرئيسية',
  isPosted: 'مرحل',
  isReversed: 'معكوس',
  activeOnly: 'الإقفالات النشطة فقط',
  customerId: 'العميل',
  customerPolicyId: 'وثيقة العميل',
  supplierId: 'المورد',
  currencyId: 'العملة',
  asOfDate: 'حتى تاريخ',
  bankId: 'البنك',
  bankAccountId: 'الحساب البنكي',
  invoiceId: 'رقم الفاتورة الداخلي',
  supplierName: 'اسم المورد',
  referenceDate: 'حتى تاريخ',
  dueThroughDate: 'الاستحقاق حتى تاريخ',
  minRemainingAmount: 'أقل مبلغ متبقٍ',
  maxRemainingAmount: 'أعلى مبلغ متبقٍ',
  availableAmount: 'المبلغ المتاح للسداد',
  minAmount: 'أقل مبلغ',
  maxAmount: 'أعلى مبلغ',
  taxId: 'الضريبة',
  taxType: 'نوع الضريبة',
  search: 'بحث باسم المورد',
  searchTerm: 'بحث',
  isActive: 'نشط',
  category: 'التصنيف',
  providerClass: 'فئة المورد',
  importanceLevel: 'مستوى الأهمية',
  partyStatus: 'حالة المورد',
  governorateId: 'المحافظة',
  governorate: 'المحافظة',
  sortBy: 'ترتيب حسب',
  sortOrder: 'اتجاه الترتيب',
  transferType: 'نوع التحويل',
};

export const resolveReport = (report, filters = {}) => {
  if (!report.modes) return report;
  const value = filters[report.modeField] ?? report.defaultMode;
  const mode = report.modes.find((item) => item.value === value);
  if (!mode) throw new Error('نوع العرض غير صحيح');
  return {
    ...report,
    ...mode,
    modeValue: value,
    fields: mode.fields ?? report.fields,
    required: mode.required ?? report.required,
  };
};

export const getInitialReportFilters = (
  report,
  today = new Date(),
  incoming = {}
) => {
  const allowed = new Set([
    'pageNumber',
    'pageSize',
    report.modeField,
    ...(report.fields ?? []),
    ...(report.modes ?? []).flatMap((mode) => mode.fields ?? []),
  ]);
  const overrides = Object.fromEntries(
    Object.entries(incoming).filter(([field]) => allowed.has(field))
  );
  if (
    report.modes &&
    !report.modes.some((mode) => mode.value === overrides[report.modeField])
  ) {
    overrides[report.modeField] = report.defaultMode;
  }
  const fields = [
    ...(report.fields ?? []),
    ...(report.modes ?? []).flatMap((mode) => mode.fields ?? []),
  ];
  return {
    ...report.defaults,
    ...(fields.includes('date')
      ? {
          date: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`,
        }
      : {}),
    ...overrides,
    pageNumber: Math.max(1, Math.trunc(Number(overrides.pageNumber)) || 1),
    pageSize: Math.max(1, Math.trunc(Number(overrides.pageSize)) || 25),
  };
};

export const validateReportFilters = (report, filters) => {
  let active;
  try {
    active = resolveReport(report, filters);
  } catch (error) {
    return error.message;
  }
  const fields = active.fields ?? [];
  for (const field of active.required ?? []) {
    if (!filters[field]) return `اختر ${reportFieldLabels[field]}`;
  }
  for (const field of fields.filter((field) =>
    reportNumberFields.includes(field)
  )) {
    if (
      filters[field] !== '' &&
      filters[field] != null &&
      (!Number.isSafeInteger(Number(filters[field])) ||
        Number(filters[field]) <= 0)
    ) {
      return `قيمة ${reportFieldLabels[field]} غير صحيحة`;
    }
  }
  for (const field of fields.filter((field) =>
    reportDecimalFields.includes(field)
  )) {
    if (
      filters[field] !== '' &&
      filters[field] != null &&
      (!Number.isFinite(Number(filters[field])) || Number(filters[field]) < 0)
    )
      return `قيمة ${reportFieldLabels[field]} غير صحيحة`;
  }
  for (const [minimum, maximum] of [
    ['minAmount', 'maxAmount'],
    ['minRemainingAmount', 'maxRemainingAmount'],
  ]) {
    if (
      fields.includes(minimum) &&
      filters[minimum] !== '' &&
      filters[minimum] != null &&
      filters[maximum] !== '' &&
      filters[maximum] != null &&
      Number(filters[minimum]) > Number(filters[maximum])
    )
      return 'يجب ألا يتجاوز الحد الأدنى للمبلغ الحد الأعلى';
  }
  for (const field of fields.filter((field) =>
    reportBooleanFields.includes(field)
  )) {
    const value = filters[field];
    if (
      value !== '' &&
      value != null &&
      ![true, false, 'true', 'false'].includes(value)
    )
      return `قيمة ${reportFieldLabels[field]} غير صحيحة`;
  }
  if (
    fields.includes('fromLevel') &&
    filters.fromLevel &&
    filters.toLevel &&
    Number(filters.fromLevel) > Number(filters.toLevel)
  )
    return 'يجب أن يكون مستوى البداية أقل من أو يساوي مستوى النهاية';
  if (
    fields.includes('filterByCostCenter') &&
    (filters.filterByCostCenter === true ||
      filters.filterByCostCenter === 'true') &&
    !filters.costCenterId
  )
    return 'اختر مركز التكلفة';
  if (
    fields.includes('fromDate') &&
    filters.fromDate &&
    filters.toDate &&
    filters.fromDate > filters.toDate
  )
    return 'يجب أن يكون تاريخ البداية قبل تاريخ النهاية';
  return '';
};

export const buildReportRequest = (report, filters = {}) => {
  const error = validateReportFilters(report, filters);
  if (error) throw new Error(error);
  const active = resolveReport(report, filters);
  let url = active.endpoint;
  const params = {};
  for (const field of active.fields ?? []) {
    const value = filters[field];
    if (value === '' || value == null) continue;
    if (url.includes(`{${field}}`))
      url = url.replace(`{${field}}`, encodeURIComponent(value));
    else
      params[active.paramNames?.[field] ?? field] =
        reportNumberFields.includes(field) ||
        reportDecimalFields.includes(field)
          ? Number(value)
          : reportBooleanFields.includes(field)
            ? value === true || value === 'true'
            : value;
  }
  if (active.modeField === 'viewMode' && active.modeValue !== '')
    params.viewMode = active.modeValue;
  if (active.paginated) {
    params[active.paramNames?.pageNumber ?? 'pageNumber'] = Math.max(
      1,
      Math.trunc(Number(filters.pageNumber)) || 1
    );
    params[active.paramNames?.pageSize ?? 'pageSize'] = Math.max(
      1,
      Math.trunc(Number(filters.pageSize)) || 25
    );
  }
  Object.assign(params, active.fixedParams);
  return { url, params };
};
