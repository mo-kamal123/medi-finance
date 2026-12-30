import { accountingT } from '../accounting-i18n.js';
export const batchId = (batch) =>
  batch?.openingBalanceBatchID ??
  batch?.openingBalanceBatchId ??
  batch?.batchID ??
  batch?.batchId ??
  batch?.id;
export const accountId = (account) =>
  account?.accountID ?? account?.accountId ?? account?.id;
export const unwrap = (value) =>
  value?.data != null ? unwrap(value.data) : value;
export const rowsOf = (value) => {
  const data = unwrap(value);
  if (Array.isArray(data)) return data;
  return (
    data?.items ??
    data?.batches ??
    data?.accounts ??
    data?.rows ??
    data?.lines ??
    []
  );
};
export const batchStatus = (batch) => {
  if (batch?.isPosted === true) return 'Posted';
  const value = batch?.statusName ?? batch?.status;
  return (
    ['Draft', 'Validated', 'Approved', 'Posted'].find(
      (status) => status.toLowerCase() === String(value).toLowerCase()
    ) ?? ''
  );
};
export const sectionLabels = {
  get general() {
    return accountingT('accounting:labels.generalAccounts');
  },
  get customers() {
    return accountingT('accounting:labels.customersAndPolicies');
  },
  get suppliers() {
    return accountingT('accounting:labels.suppliersAndBatches');
  },
  get banks() {
    return accountingT('accounting:labels.banks');
  },
  get cash() {
    return accountingT('accounting:labels.cashAccounts');
  },
  get cheques() {
    return accountingT('accounting:labels.outstandingCheques');
  },
};
export const lineSection = (line) => {
  if (line.customerID != null) return 'customers';
  if (line.supplierID != null) return 'suppliers';
  if (line.bankAccountID != null) return 'banks';
  if (line.cashAccountID != null) return 'cash';
  return 'general';
};
export const lineKey = (line) =>
  [
    lineSection(line),
    line.accountID,
    line.customerID,
    line.customerPolicyID,
    line.supplierID,
    line.bankAccountID,
    line.cashAccountID,
  ]
    .map((value) => value ?? '')
    .join(':');
export const serverTotals = (batch) => {
  const totals = batch?.totals ?? batch ?? {};
  return {
    debit: totals.totalDebit ?? totals.totalOpeningDebit,
    credit: totals.totalCredit ?? totals.totalOpeningCredit,
    difference: totals.difference ?? totals.balanceDifference,
  };
};
export const validationErrors = (value) => {
  const data = unwrap(value);
  const errors =
    data?.validationErrors ?? data?.errors ?? data?.validation?.errors ?? [];
  if (Array.isArray(errors))
    return errors.map((error) =>
      typeof error === 'string'
        ? {
            message: error,
          }
        : error
    );
  if (errors && typeof errors === 'object')
    return Object.entries(errors).flatMap(([section, messages]) =>
      (Array.isArray(messages) ? messages : [messages]).map((message) =>
        typeof message === 'object'
          ? {
              section,
              ...message,
            }
          : {
              section,
              message: String(message),
            }
      )
    );
  return typeof errors === 'string'
    ? [
        {
          message: errors,
        },
      ]
    : [];
};
export const canApproveBatch = (batch, dirty = false, validation) => {
  const difference = reconciliationTotals(batch).difference;
  return (
    !dirty &&
    reconciliationReady(batch) &&
    batchStatus(batch) === 'Validated' &&
    batch?.canApprove !== false &&
    ['string', 'number'].includes(typeof difference) &&
    difference != null &&
    String(difference).trim() !== '' &&
    Number.isFinite(Number(difference)) &&
    Number(difference) === 0 &&
    !validationErrors(batch).length &&
    !validationErrors(validation).length &&
    batch?.isValid !== false &&
    validation?.isValid !== false &&
    validation?.success !== false &&
    batch?.success !== false
  );
};
export const amountIsValid = (value) =>
  /^(?:0|[1-9]\d*)(?:\.\d{0,2})?$/.test(String(value)) &&
  Number.isFinite(Number(value)) &&
  Number(value) <= Number.MAX_SAFE_INTEGER / 100;
export const editAmount = (line, field, value) => {
  if (value !== '' && !amountIsValid(value)) return line;
  const other = field === 'openingDebit' ? 'openingCredit' : 'openingDebit';
  return {
    ...line,
    [field]: value,
    ...(Number(value) > 0
      ? {
          [other]: '',
        }
      : {}),
  };
};
const specialFields = [
  'customerID',
  'customerId',
  'supplierID',
  'supplierId',
  'bankAccountID',
  'bankAccountId',
  'cashAccountID',
  'cashAccountId',
];
export const isCashAccount = (account) =>
  account.isCashAccount === true ||
  account.cashAccountID != null ||
  account.cashAccountId != null ||
  String(account.accountPurpose ?? '').toLowerCase() === 'cash';
export const isGeneralAccount = (account) => {
  const purpose = String(
    account.accountPurpose ?? account.subledgerType ?? ''
  ).toLowerCase();
  return (
    account.isActive !== false &&
    account.isActivated !== false &&
    account.hasChildren !== true &&
    account.isHeader !== true &&
    account.isHeaderAccount !== true &&
    account.isFinal !== false &&
    account.isLeaf !== false &&
    account.lockedInJournal === false &&
    !isCashAccount(account) &&
    !specialFields.some((field) => account[field] != null) &&
    ![
      'customer',
      'customers',
      'supplier',
      'suppliers',
      'bank',
      'cash',
    ].includes(purpose) &&
    account.isCustomerAccount !== true &&
    account.isSupplierAccount !== true &&
    account.isBankAccount !== true
  );
};
export const createBatchPayload = (
  form,
  draftLines,
  { allowEmpty = false } = {}
) => {
  const period = Number(form.financialPeriodID);
  if (!Number.isSafeInteger(period) || period <= 0)
    throw new Error(accountingT('accounting:labels.selectAFinancialPeriod'));
  const date = String(form.openingDate ?? '').split('T')[0];
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    throw new Error(accountingT('accounting:labels.enterAValidOpeningDate'));
  const keys = new Set();
  const generalAccounts = new Set();
  const specialAccounts = new Set();
  const lines = draftLines.flatMap((line, index) => {
    for (const field of ['openingDebit', 'openingCredit']) {
      if (
        line[field] !== '' &&
        line[field] != null &&
        !amountIsValid(line[field])
      )
        throw new Error(
          accountingT(
            'accounting:messages.lineTheAmountMustBePositiveWithAtMost',
            {
              v0: index + 1,
            }
          )
        );
    }
    const openingDebit = Number(line.openingDebit || 0);
    const openingCredit = Number(line.openingCredit || 0);
    if (!openingDebit && !openingCredit) return [];
    if (openingDebit && openingCredit)
      throw new Error(
        accountingT(
          'accounting:messages.lineDebitAndCreditCannotBothBeEntered',
          {
            v0: index + 1,
          }
        )
      );
    if (
      !Number.isSafeInteger(Number(line.accountID)) ||
      Number(line.accountID) <= 0
    )
      throw new Error(
        accountingT(
          'accounting:messages.lineTheChartAccountWasNotIdentifiedByThe',
          {
            v0: index + 1,
          }
        )
      );
    const key = lineKey(line);
    if (keys.has(key))
      throw new Error(
        accountingT('accounting:messages.lineDuplicateBalance', {
          v0: index + 1,
        })
      );
    keys.add(key);
    const section = lineSection(line);
    if (section === 'suppliers' && line.hasBatches === true)
      throw new Error(
        accountingT(
          'accounting:messages.lineTheSupplierBalanceIsIncludedInBatches',
          {
            v0: index + 1,
          }
        )
      );
    (section === 'general' ? generalAccounts : specialAccounts).add(
      String(line.accountID)
    );
    const result = {
      accountID: Number(line.accountID),
      openingDebit,
      openingCredit,
      descriptionAr: line.descriptionAr?.trim() || null,
    };
    for (const field of [
      'customerID',
      'customerPolicyID',
      'supplierID',
      'bankAccountID',
      'cashAccountID',
    ]) {
      const value = line[field];
      if (
        value != null &&
        (!Number.isSafeInteger(Number(value)) || Number(value) <= 0)
      )
        throw new Error(
          accountingT('accounting:messages.lineInvalidId', {
            v0: index + 1,
          })
        );
      result[field] = value == null ? null : Number(value);
    }
    if (result.customerPolicyID != null && result.customerID == null)
      throw new Error(
        accountingT('accounting:messages.lineThePolicyIsNotLinkedToACustomer', {
          v0: index + 1,
        })
      );
    if (
      ['customerID', 'supplierID', 'bankAccountID', 'cashAccountID'].filter(
        (field) => result[field] != null
      ).length > 1
    )
      throw new Error(
        accountingT(
          'accounting:messages.lineTheBalanceCannotBeRepeatedInMoreThan',
          {
            v0: index + 1,
          }
        )
      );
    return [result];
  });
  if (!lines.length && !allowEmpty)
    throw new Error(
      accountingT('accounting:labels.enterAtLeastOneOpeningBalance')
    );
  if ([...generalAccounts].some((id) => specialAccounts.has(id)))
    throw new Error(
      accountingT(
        'accounting:messages.doNotEnterTheSubledgerAccountBalanceAgainUnder'
      )
    );
  return {
    financialPeriodID: period,
    openingDate: `${date}T00:00:00`,
    lines,
  };
};
export const getOpeningBalanceAccess = (permissions) => {
  const resource = permissions?.OpeningBalances;
  const canView = resource?.View === true;
  return {
    canView,
    canCreate: canView && resource?.Create === true,
    canEdit: canView && resource?.Edit === true,
    canPost: canView && resource?.Post === true,
  };
};

// These are server values, never aggregates derived from the displayed lines.
export const reconciliationTotals = (batch) => {
  const r = batch?.reconciliation ?? {};
  return {
    debit: r.trialBalanceDebit ?? batch?.trialBalanceTotalDebit,
    credit: r.trialBalanceCredit ?? batch?.trialBalanceTotalCredit,
    difference: r.difference ?? serverTotals(batch).difference,
    customerBalance: r.customerTrialBalance,
    customerDetails: r.customerDetails,
    customerDifference: r.customerDifference,
    supplierBalance: r.supplierTrialBalance,
    supplierDetails: r.supplierDetails,
    supplierDifference: r.supplierDifference,
  };
};
const knownNumber = (value) =>
  ['string', 'number'].includes(typeof value) &&
  String(value).trim() !== '' &&
  Number.isFinite(Number(value));
export const reconciliationReady = (batch) => {
  const totals = reconciliationTotals(batch);
  const rows = batch?.reconciliation?.accountDifferences ?? [];
  if (!Array.isArray(rows)) return false;
  return (
    Object.values(totals).every(knownNumber) &&
    Number(totals.debit) === Number(totals.credit) &&
    ['difference', 'customerDifference', 'supplierDifference'].every(
      (key) => Number(totals[key]) === 0
    ) &&
    !rows.some(
      (row) =>
        !knownNumber(row.difference) ||
        Number(row.difference) !== 0 ||
        row.isMatched === false
    ) &&
    batch?.reconciliation?.isMatched !== false
  );
};
export const canValidateBatch = (batch, dirty = false) =>
  !dirty &&
  ['Draft', 'Validated'].includes(batchStatus(batch)) &&
  batch?.canValidate !== false &&
  reconciliationReady(batch) &&
  !validationErrors(batch).length;
export const getOpeningSteps = () => [
  accountingT('accounting:labels.trialBalance'),
  accountingT('accounting:labels.customersAndPolicies'),
  accountingT('accounting:labels.suppliersAndBatches'),
  accountingT('accounting:labels.reviewAndPosting'),
];
