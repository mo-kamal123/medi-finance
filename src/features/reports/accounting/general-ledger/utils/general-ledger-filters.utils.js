import { toApiDateTime } from '../../../../transactions/entries/utils/journal-entry.utils';

export const DEFAULT_GENERAL_LEDGER_FILTERS = {
  accountId: '',
  fromDate: '',
  toDate: '',
  financialPeriodId: '',
  costCenterId: '',
  customerId: '',
  customerPolicyId: '',
  supplierId: '',
  currencyId: '',
  partyType: '',
  sourceType: '',
};

const cleanValue = (value) => {
  if (value === '' || value === null || value === undefined) return undefined;
  return value;
};

export const buildGeneralLedgerQueryParams = (filters = {}) => {
  const params = {
    accountId: filters.accountId ? Number(filters.accountId) : undefined,
    fromDate: filters.fromDate ? toApiDateTime(filters.fromDate) : undefined,
    toDate: filters.toDate ? toApiDateTime(filters.toDate) : undefined,
    financialPeriodId: filters.financialPeriodId
      ? Number(filters.financialPeriodId)
      : undefined,
    costCenterId: filters.costCenterId
      ? Number(filters.costCenterId)
      : undefined,
    customerId: filters.customerId ? Number(filters.customerId) : undefined,
    customerPolicyId:
      filters.customerId && filters.customerPolicyId
        ? Number(filters.customerPolicyId)
        : undefined,
    supplierId: filters.supplierId ? Number(filters.supplierId) : undefined,
    currencyId: filters.currencyId ? Number(filters.currencyId) : undefined,
    partyType: cleanValue(filters.partyType),
    sourceType: cleanValue(filters.sourceType),
  };

  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined)
  );
};

export const countActiveGeneralLedgerFilters = (
  filters = {},
  { exclude = [] } = {}
) => {
  return Object.entries(filters).filter(([key, value]) => {
    if (key === 'viewMode') return false;
    if (exclude.includes(key)) return false;
    return value !== '' && value !== null && value !== undefined;
  }).length;
};

// Keep the account information on each movement when responses group their
// entries under account sections instead of returning the original flat list.
export const getGeneralLedgerEntries = (response, context = {}) => {
  const collect = (value, account = {}) => {
    if (!value || typeof value !== 'object') return [];
    if (Array.isArray(value))
      return value.flatMap((item) => collect(item, account));
    if (value.data != null) return collect(value.data, account);
    for (const key of [
      'entries',
      'transactions',
      'items',
      'results',
      'accounts',
    ]) {
      if (Array.isArray(value[key])) {
        const { [key]: children, ...metadata } = value;
        return collect(children, { ...account, ...metadata });
      }
    }
    if (
      context.accountID != null &&
      ![
        'debitAmount',
        'creditAmount',
        'runningBalance',
        'entryDate',
        'journalEntryID',
        'journalEntryDetailID',
      ].some((key) => Object.hasOwn(value, key))
    )
      return [];
    const row = {
      ...account,
      ...value,
      accountID:
        value.accountID ??
        value.accountId ??
        value.AccountID ??
        account.accountID ??
        account.accountId ??
        account.AccountID,
    };
    if (row.accountID == null && row.accountId == null && row.AccountID == null)
      return [];
    return [
      { ...row, accountID: row.accountID ?? row.accountId ?? row.AccountID },
    ];
  };
  return collect(response, context);
};
