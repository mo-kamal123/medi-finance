import { transactionsT } from '../../transactions-i18n.js';
const positiveId = (value) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};
const dateBound = (value, endOfDay = false) => {
  if (!value) return undefined;
  const date = String(value);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  ) {
    throw new Error(transactionsT('transactions:labels.selectAValidDate'));
  }
  return `${date}T${endOfDay ? '23:59:59.999' : '00:00:00'}`;
};
export const buildBulkPostJournalEntriesPayload = ({
  journalEntryIds = [],
  financialPeriodID,
  fromDate,
  toDate,
} = {}) => {
  if (
    !Array.isArray(journalEntryIds) ||
    journalEntryIds.some((id) => !positiveId(id))
  ) {
    throw new Error(transactionsT('transactions:labels.invalidEntryIds'));
  }
  const payload = {
    journalEntryIds: [...new Set(journalEntryIds.map(Number))],
  };
  if (financialPeriodID !== '' && financialPeriodID != null) {
    const id = positiveId(financialPeriodID);
    if (!id)
      throw new Error(
        transactionsT('transactions:labels.selectAValidFinancialPeriod')
      );
    payload.financialPeriodID = id;
  }
  if (fromDate) payload.fromDate = dateBound(fromDate);
  if (toDate) payload.toDate = dateBound(toDate, true);
  if (fromDate && toDate && fromDate > toDate) {
    throw new Error(
      transactionsT('transactions:labels.theStartDateMustNotBeAfterTheEndDate')
    );
  }
  if (
    !payload.journalEntryIds.length &&
    !payload.financialPeriodID &&
    !fromDate &&
    !toDate
  ) {
    throw new Error(
      transactionsT(
        'transactions:labels.selectEntriesAFinancialPeriodOrADateRangeTo'
      )
    );
  }
  return payload;
};
