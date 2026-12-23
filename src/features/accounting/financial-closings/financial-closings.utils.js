export const periodId = (period) =>
  period?.financialPeriodID ?? period?.financialPeriodId ?? period?.id;
export const periodLabel = (period) =>
  period?.nameAr ||
  period?.financialPeriodNameAr ||
  period?.nameEn ||
  String(periodId(period) ?? '');
export const datePart = (value) => String(value ?? '').split('T')[0];
export const closureId = (closure) =>
  closure?.closureID ??
  closure?.closureId ??
  closure?.financialClosingID ??
  closure?.financialClosingId ??
  closure?.financialPeriodClosureID ??
  closure?.financialPeriodClosureId ??
  closure?.id;
export const closureType = (closure) => {
  const typeNames = [
    closure?.closureTypeName,
    closure?.closureTypeNameAr,
    closure?.closureType,
    closure?.type,
  ].map((value) =>
    String(value ?? '')
      .replace(/[\s_-]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .toLowerCase()
  );
  if (
    closure?.isYearEnd === true ||
    closure?.isAnnual === true ||
    typeNames.some((value) =>
      ['yearend', 'annual', 'yearly', 'سنوي', 'اقفالسنوي'].includes(value)
    )
  )
    return 'YearEnd';
  const value = String(closure?.closureType ?? closure?.type ?? '')
    .replace(/[\s_-]/g, '')
    .toLowerCase();
  if (['1', 'monthly'].includes(value)) return 'Monthly';
  if (['2', 'period'].includes(value)) return 'Period';
  if (['3', 'yearend', 'annual', 'yearly'].includes(value)) return 'YearEnd';
  return '';
};
export const closureTypeLabel = (closure) =>
  ({ Monthly: 'شهري', Period: 'فترة', YearEnd: 'سنوي' })[
    closureType(closure)
  ] ||
  closure?.closureTypeNameAr ||
  closure?.closureTypeName ||
  'غير محدد';
export const closureIsActive = (closure, activeOnly = false) => {
  if (
    closure?.isActive === false ||
    closure?.active === false ||
    closure?.isReopened === true ||
    closure?.reopenedAt ||
    closure?.reopenedDate
  )
    return false;
  return closure?.isActive === true || closure?.active === true || activeOnly;
};
export const canReopenClosure = (closure, activeOnly = false) =>
  closure?.canReopen !== false &&
  closure?.isReopenable !== false &&
  ['Monthly', 'Period'].includes(closureType(closure)) &&
  closureIsActive(closure, activeOnly) &&
  Number.isSafeInteger(Number(closureId(closure))) &&
  Number(closureId(closure)) > 0;

const positiveId = (value, label) => {
  if (!Number.isSafeInteger(Number(value)) || Number(value) <= 0)
    throw new Error(`اختر ${label}`);
  return Number(value);
};
const validDate = (value) => {
  const date = datePart(value);
  const [year, month, day] = date.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  )
    throw new Error('أدخل تاريخ إقفال صحيحًا');
  return date;
};
const reasonText = (value) => {
  const reason = String(value ?? '').trim();
  if (!reason) throw new Error('أدخل سبب العملية');
  return reason;
};
const getOpenPeriod = (id, periods) => {
  if (!periods) return undefined;
  const period = periods.find((item) => Number(periodId(item)) === id);
  if (!period) throw new Error('اختر فترة مالية من القائمة');
  if (period.isClosed === true)
    throw new Error('الفترة المالية المختارة مقفلة بالفعل');
  return period;
};

export const buildClosePayload = (values, periods) => {
  const financialPeriodID = positiveId(
    values.financialPeriodID,
    'الفترة المالية'
  );
  const period = getOpenPeriod(financialPeriodID, periods);
  const nextFinancialPeriodID = positiveId(
    values.nextFinancialPeriodID,
    'الفترة المالية الجديدة'
  );
  if (financialPeriodID === nextFinancialPeriodID)
    throw new Error('الفترة الجديدة يجب أن تختلف عن الفترة الحالية');
  getOpenPeriod(nextFinancialPeriodID, periods);
  const fromDate = validDate(values.fromDate);
  const toDate = validDate(values.toDate);
  if (fromDate > toDate)
    throw new Error('يجب ألا يسبق تاريخ النهاية تاريخ البداية');
  if (!['Monthly', 'Period'].includes(values.closureType))
    throw new Error('اختر إقفالًا شهريًا أو إقفال فترة');
  if (
    values.closureType === 'Monthly' &&
    fromDate.slice(0, 7) !== toDate.slice(0, 7)
  )
    throw new Error(
      'الإقفال الشهري يجب أن يكون داخل شهر واحد؛ استخدم إقفال فترة للمدد الأطول'
    );
  if (
    (period?.startDate && fromDate < datePart(period.startDate)) ||
    (period?.endDate && toDate > datePart(period.endDate))
  )
    throw new Error('مدة الإقفال يجب أن تكون داخل الفترة المالية المختارة');
  return {
    financialPeriodID,
    nextFinancialPeriodID,
    fromDate: `${fromDate}T00:00:00`,
    toDate: `${toDate}T00:00:00`,
    closureType: values.closureType,
    reason: reasonText(values.reason),
  };
};

export const buildYearEndPayload = (values, periods) => {
  const financialPeriodID = positiveId(
    values.financialPeriodID,
    'الفترة المالية الحالية'
  );
  const nextFinancialPeriodID = positiveId(
    values.nextFinancialPeriodID,
    'الفترة المالية الجديدة'
  );
  if (financialPeriodID === nextFinancialPeriodID)
    throw new Error('الفترة الجديدة يجب أن تختلف عن الفترة الحالية');
  const current = getOpenPeriod(financialPeriodID, periods);
  const next = getOpenPeriod(nextFinancialPeriodID, periods);
  if (
    current?.endDate &&
    next?.startDate &&
    datePart(next.startDate) <= datePart(current.endDate)
  )
    throw new Error('الفترة الجديدة يجب أن تبدأ بعد انتهاء الفترة الحالية');
  return {
    financialPeriodID,
    nextFinancialPeriodID,
    retainedEarningsAccountID: positiveId(
      values.retainedEarningsAccountID,
      'حساب الأرباح المحتجزة'
    ),
    reason: reasonText(values.reason),
  };
};

export const buildReopenPayload = (values) => ({
  reason: reasonText(values.reason),
});

export const closureRows = (response) => {
  if (Array.isArray(response)) return response;
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  return (
    [
      payload?.items,
      payload?.closures,
      payload?.financialClosings,
      payload?.results,
    ].find(Array.isArray) ?? []
  );
};
