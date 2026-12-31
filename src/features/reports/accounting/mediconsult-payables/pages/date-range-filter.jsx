import { accountingReportsDir } from '../../accounting-reports-i18n.js';
import { useTranslation as useAccountingReportsTranslation } from 'react-i18next';
import { useCallback, useId, useRef, useState } from 'react';
import { Calendar } from 'lucide-react';
import { formatDate } from '../../../../../shared/utils/report-formatters';
import Dropdown from '../../../../../shared/ui/dropdown';
const DateRangeFilter = ({ from = '', to = '', onChange }) => {
  const { t: managementT } =
    useAccountingReportsTranslation('accountingReports');
  const id = useId();
  const wrapper = useRef(null);
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState({
    from,
    to,
  });
  const invalid = range.from && range.to && range.from > range.to;
  const close = useCallback(() => setOpen(false), []);
  return (
    <div ref={wrapper} className="relative">
      <label
        htmlFor={id}
        className="mb-1 block text-sm font-medium text-gray-700"
      >
        {managementT('labels.dateRange')}
      </label>
      <button
        id={id}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-range`}
        onClick={() => {
          setRange({
            from,
            to,
          });
          setOpen(!open);
        }}
        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-start text-sm"
      >
        <span className="truncate">
          {from || to
            ? `${from ? formatDate(from) : managementT('labels.fromDate')} – ${to ? formatDate(to) : managementT('labels.toDate')}`
            : managementT('labels.fromDateToDate')}
        </span>
        <Calendar size={16} className="shrink-0 text-gray-400" />
      </button>
      <Dropdown isOpen={open} onClose={close} anchorRef={wrapper} width={288}>
        <div
          id={`${id}-range`}
          dir={accountingReportsDir()}
          className="space-y-3 p-4"
        >
          <label className="block text-sm text-gray-700">
            {managementT('labels.fromDate')}
            <input
              type="date"
              value={range.from}
              onChange={(event) =>
                setRange((previous) => ({
                  ...previous,
                  from: event.target.value,
                }))
              }
              className="mt-1 w-full rounded-lg border border-gray-200 p-2"
            />
          </label>
          <label className="block text-sm text-gray-700">
            {managementT('labels.toDate')}
            <input
              type="date"
              value={range.to}
              min={range.from || undefined}
              onChange={(event) =>
                setRange((previous) => ({
                  ...previous,
                  to: event.target.value,
                }))
              }
              className="mt-1 w-full rounded-lg border border-gray-200 p-2"
            />
          </label>
          {invalid && (
            <p role="alert" className="text-sm text-red-600">
              {managementT('labels.theEndDateMustBeOnOrAfterTheStart')}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
              onClick={() => {
                onChange({
                  from: '',
                  to: '',
                });
                setOpen(false);
              }}
            >
              {managementT('labels.clear')}
            </button>
            <button
              type="button"
              disabled={Boolean(invalid)}
              className="rounded-lg bg-primary px-3 py-2 text-sm text-white disabled:opacity-50"
              onClick={() => {
                onChange(range);
                setOpen(false);
              }}
            >
              {managementT('labels.apply')}
            </button>
          </div>
        </div>
      </Dropdown>
    </div>
  );
};
export default DateRangeFilter;
