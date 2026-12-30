import { accountingT } from '../accounting-i18n.js';
import {
  accountId,
  isGeneralAccount,
  isCashAccount,
  unwrap,
} from './opening-balances.utils.js';
export const manualOpeningLine = (type, record) => {
  const raw = unwrap(record) ?? {};
  const r =
    type === 'suppliers'
      ? {
          ...raw.basicInfo,
          ...raw.financeInfo,
          ...raw,
        }
      : raw;
  if (r.isActive === false || r.isActivated === false)
    throw new Error(accountingT('accounting:labels.theLineIsInactive'));
  const line = {
    accountID: r.accountID ?? r.accountId,
    accountNameAr:
      r.accountNameAr ?? r.accountName ?? r.nameAr ?? r.accountNumber,
    accountCode: r.accountCode,
    level: r.level,
    sourceName: accountingT('accounting:labels.manualEntry'),
  };
  if (type === 'general') {
    if (!isGeneralAccount(r))
      throw new Error(
        accountingT('accounting:labels.selectAnActiveGeneralPostingAccount')
      );
    line.accountID = accountId(r);
    line.accountNameAr = r.nameAr ?? r.accountNameAr;
  } else if (type === 'customers') {
    line.customerID = r.customerID ?? r.customerId;
    if (!line.customerID)
      throw new Error(
        accountingT(
          'accounting:messages.theCustomerWasNotIdentifiedByTheServer'
        )
      );
    line.customerPolicyID = r.customerPolicyID ?? r.customerPolicyId ?? null;
    line.customerNameAr = r.customerNameAr ?? r.customerName;
    line.policyNameAr = r.accountNameAr ?? r.accountNameEn;
    if (!line.policyNameAr)
      throw new Error(
        accountingT('accounting:messages.theServerDidNotReturnThePolicyName')
      );
    line.accountNameAr = r.postingAccountNameAr ?? r.controlAccountNameAr;
  } else if (type === 'suppliers') {
    const batches = r.batches;
    if (
      r.hasBatches === true ||
      Number(r.batchCount) > 0 ||
      (Array.isArray(batches) && batches.length)
    )
      throw new Error(
        accountingT(
          'accounting:messages.theSupplierBalanceIsDetailedInBatchesDoNot'
        )
      );
    if (
      r.hasBatches !== false &&
      r.batchCount !== 0 &&
      !(Array.isArray(batches) && !batches.length)
    )
      throw new Error(
        accountingT(
          'accounting:messages.theServerMustConfirmThatTheSupplierHasNo'
        )
      );
    line.supplierID = r.supplierID ?? r.supplierId ?? r.id;
    if (!line.supplierID)
      throw new Error(
        accountingT(
          'accounting:messages.theSupplierWasNotIdentifiedByTheServer'
        )
      );
    line.supplierNameAr = r.supplierNameAr ?? r.providerNameAr ?? r.nameAr;
    line.hasBatches = false;
  } else if (type === 'banks') {
    line.bankAccountID = r.bankAccountID ?? r.bankAccountId ?? r.id;
    if (!line.bankAccountID)
      throw new Error(
        accountingT('accounting:labels.theBankAccountWasNotIdentified')
      );
  } else if (type === 'cash') {
    if (!isCashAccount(r))
      throw new Error(
        accountingT(
          'accounting:messages.selectACashAccountIdentifiedByTheServer'
        )
      );
    line.accountID = accountId(r);
    line.cashAccountID = r.cashAccountID ?? r.cashAccountId ?? accountId(r);
    line.accountNameAr = r.nameAr ?? r.accountNameAr;
  } else throw new Error(accountingT('accounting:labels.invalidLineType'));
  if (
    !Number.isSafeInteger(Number(line.accountID)) ||
    Number(line.accountID) <= 0
  )
    throw new Error(
      accountingT(
        'accounting:messages.theServerDidNotIdentifyThePostingAccountFor'
      )
    );
  return line;
};
