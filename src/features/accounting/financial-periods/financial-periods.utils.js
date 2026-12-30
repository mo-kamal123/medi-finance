import { accountingName, accountingT } from '../accounting-i18n.js';
export const financialPeriodId = (period) =>
  period?.financialPeriodID ?? period?.financialPeriodId ?? period?.id;
export const financialPeriodName = (period) =>
  accountingName(period) ||
  accountingName(period, 'financialPeriodName') ||
  String(financialPeriodId(period) ?? '');
export const financialDate = (value) => {
  const date = String(value ?? '').split('T')[0];
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    throw new Error(accountingT('accounting:labels.enterAValidDate'));
  return date;
};
export const todayInCairo = (now = new Date()) => {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  return ['year', 'month', 'day']
    .map((type) => parts.find((part) => part.type === type).value)
    .join('-');
};
export const unwrapPeriodResponse = (value) => {
  if (value?.success === false || value?.isSuccess === false)
    throw Object.assign(
      new Error(
        value.message ||
          accountingT(
            'accounting:labels.unableToCompleteTheFinancialPeriodAction'
          )
      ),
      {
        response: {
          data: value,
        },
      }
    );
  return value?.data != null ? unwrapPeriodResponse(value.data) : value;
};
export const financialPeriodRows = (value) => {
  const data = unwrapPeriodResponse(value);
  const rows = Array.isArray(data)
    ? data
    : (data?.items ?? data?.financialPeriods ?? data?.periods);
  if (!Array.isArray(rows))
    throw new Error(
      accountingT('accounting:labels.unableToReadTheFinancialPeriodList')
    );
  return rows;
};
export const periodState = (period) => {
  if (
    period?.isActive === false ||
    String(period?.status).toLowerCase() === 'inactive'
  )
    return 'inactive';
  if (
    period?.isClosed === true ||
    String(period?.status).toLowerCase() === 'closed'
  )
    return 'closed';
  return 'open';
};
export const periodContainsDate = (period, date = todayInCairo()) =>
  Boolean(
    period?.startDate &&
    period?.endDate &&
    String(period.startDate).slice(0, 10) <= date &&
    date <= String(period.endDate).slice(0, 10)
  );
export const resolvedPeriod = (value, date) => {
  const data = unwrapPeriodResponse(value);
  const period = data?.financialPeriod ?? data?.period ?? data;
  if (!period || Array.isArray(period))
    throw new Error(
      accountingT(
        'accounting:messages.theServerDidNotIdentifyASingleFinancialPeriod'
      )
    );
  const id = typeof period === 'number' ? period : financialPeriodId(period);
  if (!Number.isSafeInteger(Number(id)) || Number(id) <= 0)
    throw new Error(
      accountingT(
        'accounting:messages.noSuitableFinancialPeriodExistsForTheTransactionDate'
      )
    );
  if (periodState(period) === 'closed')
    throw new Error(
      accountingT(
        'accounting:messages.theFinancialPeriodForTheTransactionDateIsClosed'
      )
    );
  if (periodState(period) === 'inactive')
    throw new Error(
      accountingT(
        'accounting:messages.theFinancialPeriodForTheTransactionDateIsInactive'
      )
    );
  if ((period.startDate || period.endDate) && !periodContainsDate(period, date))
    throw new Error(
      accountingT(
        'accounting:messages.theReturnedPeriodDoesNotIncludeTheTransactionDate'
      )
    );
  return typeof period === 'number'
    ? {
        financialPeriodID: period,
      }
    : {
        ...period,
        financialPeriodID: Number(id),
      };
};
export const buildFinancialPeriodPayload = (values) => {
  const nameAr = String(values.nameAr ?? '').trim();
  const nameEn = String(values.nameEn ?? '').trim();
  if (!nameAr || !nameEn)
    throw new Error(
      accountingT('accounting:messages.enterThePeriodNameInArabicAndEnglish')
    );
  const startDate = financialDate(values.startDate);
  const endDate = financialDate(values.endDate);
  if (endDate < startDate)
    throw new Error(
      accountingT('accounting:messages.thePeriodEndDateMustNotPrecedeTheStart')
    );
  if (values.periodType == null || values.periodType === '')
    throw new Error(accountingT('accounting:labels.selectAPeriodType'));
  return {
    nameAr,
    nameEn,
    periodType: values.periodType,
    startDate: `${startDate}T00:00:00`,
    endDate: `${endDate}T00:00:00`,
    isActive: values.isActive !== false,
  };
};
