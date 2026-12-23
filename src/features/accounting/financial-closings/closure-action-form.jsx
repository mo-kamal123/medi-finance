import { useState } from 'react';
import DateInput from '../../../shared/ui/date-input';
import SearchableSelect from '../../../shared/ui/searchable-select';
import AccountSearchSelect from '../../transactions/entries/components/account-search-select';
import {
  buildClosePayload,
  buildYearEndPayload,
  buildReopenPayload,
  canReopenClosure,
  closureId,
  periodId,
  periodLabel,
} from './financial-closings.utils';

const ClosureActionForm = ({
  operation,
  periods,
  initialPeriodId,
  closure,
  activeOnly,
  busy,
  onReview,
}) => {
  const [values, setValues] = useState({
    financialPeriodID: initialPeriodId || '',
    nextFinancialPeriodID: '',
    retainedEarningsAccountID: '',
    closureType: 'Monthly',
    fromDate: '',
    toDate: '',
    reason: '',
  });
  const [error, setError] = useState('');
  const change = (key, value) => {
    setError('');
    setValues((previous) => ({
      ...previous,
      [key]: value,
      ...(key === 'financialPeriodID' &&
      String(previous.nextFinancialPeriodID) === String(value)
        ? { nextFinancialPeriodID: '' }
        : {}),
    }));
  };
  const openPeriods = periods.filter((period) => period.isClosed !== true);
  const options = openPeriods.map((period) => ({
    value: String(periodId(period)),
    label: periodLabel(period),
  }));
  const submit = (event) => {
    event.preventDefault();
    if (busy) return;
    try {
      const payload =
        operation === 'Close'
          ? buildClosePayload(values, periods)
          : operation === 'YearEnd'
            ? buildYearEndPayload(values, periods)
            : buildReopenPayload(values);
      if (operation === 'Reopen' && !canReopenClosure(closure, activeOnly))
        throw new Error('لا يمكن إعادة فتح هذا الإقفال من هذه العملية');
      onReview({
        operation,
        payload,
        closure,
        id: closureId(closure),
        currentPeriodName: periodLabel(
          periods.find(
            (period) =>
              Number(periodId(period)) === Number(values.financialPeriodID)
          )
        ),
        nextPeriodName: periodLabel(
          periods.find(
            (period) =>
              Number(periodId(period)) === Number(values.nextFinancialPeriodID)
          )
        ),
      });
    } catch (failure) {
      setError(failure.message);
    }
  };
  if (operation === 'Reopen' && !closure)
    return (
      <p className="rounded-xl border border-gray-200 bg-white p-5 text-gray-600">
        اختر إقفالًا ساريًا من السجل بالأسفل لإعادة فتحه.
      </p>
    );
  return (
    <form
      onSubmit={submit}
      className="space-y-4 rounded-xl border border-gray-200 bg-white p-5"
    >
      <h2 className="text-lg font-bold">
        {operation === 'Close'
          ? 'إقفال شهري أو جزء من فترة'
          : operation === 'YearEnd'
            ? 'الإقفال السنوي'
            : `إعادة فتح الإقفال ${closureId(closure)}`}
      </h2>
      <p className="text-sm leading-6 text-gray-600">
        {operation === 'Close'
          ? 'هذا الإقفال لا ينشئ قيدًا محاسبيًا؛ يمنع الإضافة والتعديل والحذف والترحيل داخل المدة المختارة. يتحقق الخادم من عدم وجود قيود مسودة غير مرحلة داخل المدة.'
          : operation === 'YearEnd'
            ? 'ينشئ ويرحل الخادم قيود تصفير الإيرادات والمصروفات، وترحيل صافي الربح أو الخسارة إلى الأرباح المحتجزة، والرصيد الافتتاحي للفترة الجديدة، ثم يقفل الفترة الحالية بالكامل.'
            : 'تسمح إعادة الفتح بتصحيح الحركات داخل المدة. الإقفالات السنوية لا تُعاد فتحها من هذه العملية.'}
      </p>
      <fieldset disabled={busy} className="space-y-4 disabled:opacity-60">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {operation !== 'Reopen' && (
            <SearchableSelect
              label={
                operation === 'YearEnd'
                  ? 'الفترة المالية الحالية'
                  : 'الفترة المالية'
              }
              value={values.financialPeriodID}
              options={options}
              required
              placeholder="اختر الفترة المالية"
              onChange={(event) =>
                change('financialPeriodID', event.target.value)
              }
            />
          )}
          {operation !== 'Reopen' && (
            <SearchableSelect
              label="الفترة المالية الجديدة"
              required
              placeholder="اختر الفترة الجديدة"
              value={values.nextFinancialPeriodID}
              options={options.filter(
                (option) => option.value !== String(values.financialPeriodID)
              )}
              onChange={(event) =>
                change('nextFinancialPeriodID', event.target.value)
              }
            />
          )}
          {operation === 'Close' && (
            <>
              <SearchableSelect
                label="نوع الإقفال"
                value={values.closureType}
                required
                options={[
                  { value: 'Monthly', label: 'شهري' },
                  { value: 'Period', label: 'فترة أو جزء من فترة' },
                ]}
                onChange={(event) => change('closureType', event.target.value)}
              />
              <DateInput
                id="closure-from-date"
                label="من تاريخ"
                required
                value={values.fromDate}
                onChange={(event) => change('fromDate', event.target.value)}
              />
              <DateInput
                id="closure-to-date"
                label="إلى تاريخ"
                required
                value={values.toDate}
                onChange={(event) => change('toDate', event.target.value)}
              />
            </>
          )}
          {operation === 'YearEnd' && (
            <>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  حساب الأرباح المحتجزة <span className="text-red-600">*</span>
                </label>
                <AccountSearchSelect
                  value={values.retainedEarningsAccountID}
                  disabled={busy}
                  onChange={(event) =>
                    change('retainedEarningsAccountID', event.target.value)
                  }
                  placeholder="ابحث عن حساب الأرباح المحتجزة"
                />
              </div>
            </>
          )}
        </div>
        <div>
          <label
            htmlFor="closure-reason"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            سبب العملية <span className="text-red-600">*</span>
          </label>
          <textarea
            id="closure-reason"
            required
            rows={3}
            value={values.reason}
            onChange={(event) => change('reason', event.target.value)}
            className="w-full rounded-lg border border-gray-200 p-3 outline-none focus:border-primary"
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-primary px-4 py-2 font-medium text-white disabled:opacity-50"
        >
          مراجعة وتأكيد العملية
        </button>
      </fieldset>
    </form>
  );
};

export default ClosureActionForm;
