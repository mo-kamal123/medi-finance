// Operational periods are assigned atomically by the backend from the date.
// Discard legacy form fields instead of resolving or selecting a period here.
export const withoutFinancialPeriod = (payload) => {
  const {
    financialPeriodID: _id,
    financialPeriodId: _camelId,
    financialPeriod: _period,
    FinancialPeriodID: _pascalId,
    ...body
  } = payload;
  return body;
};
