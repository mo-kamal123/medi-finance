import { useEffect, useId, useRef, useState } from 'react';
import { Calendar } from 'lucide-react';
import { formatDate } from '../../../../../shared/utils/report-formatters';

const DateRangeFilter = ({ from = '', to = '', onChange }) => {
  const id = useId();
  const wrapper = useRef(null);
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState({ from, to });
  const invalid = range.from && range.to && range.from > range.to;

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event) => {
      if (!wrapper.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={wrapper} className="relative">
      <label
        htmlFor={id}
        className="mb-1 block text-sm font-medium text-gray-700"
      >
        الفترة الزمنية
      </label>
      <button
        id={id}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-range`}
        onClick={() => {
          setRange({ from, to });
          setOpen(!open);
        }}
        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-right text-sm"
      >
        <span className="truncate">
          {from || to
            ? `${from ? formatDate(from) : 'من تاريخ'} – ${to ? formatDate(to) : 'إلى تاريخ'}`
            : 'من تاريخ – إلى تاريخ'}
        </span>
        <Calendar size={16} className="shrink-0 text-gray-400" />
      </button>
      {open && (
        <div
          id={`${id}-range`}
          className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-3rem)] space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-lg"
        >
          <label className="block text-sm text-gray-700">
            من تاريخ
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
            إلى تاريخ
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
              تاريخ النهاية يجب أن يكون في تاريخ البداية أو بعده
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
              onClick={() => {
                onChange({ from: '', to: '' });
                setOpen(false);
              }}
            >
              مسح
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
              تطبيق
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DateRangeFilter;
