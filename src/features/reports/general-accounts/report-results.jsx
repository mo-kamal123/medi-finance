import Table from '../../../shared/ui/table';
import { formatCurrency } from '../../../shared/utils/formatters';
import { isReportObject, reportEntries, reportLabel } from './report-data';

const displayValue = (value, field) => {
  if (value == null || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'نعم' : 'لا';
  if (
    typeof value === 'number' &&
    !/(id|number|count)$/i.test(field) &&
    /debit|credit|balance|amount|total|cash|income|profit|capital|equity|earnings|dividends|reserves/i.test(
      field
    )
  ) {
    return (
      <span dir="ltr" className="tabular-nums">
        {formatCurrency(value)}
      </span>
    );
  }
  return String(value);
};

// Render nested sections and journal lines without flattening away financial totals.
const ReportResults = ({ value, field = 'data' }) => {
  if (!isReportObject(value)) return displayValue(value, field);
  if (Array.isArray(value)) {
    if (!value.length)
      return (
        <p className="p-4 text-center text-gray-500">لا توجد بيانات لعرضها</p>
      );
    const rows = value.map((item) =>
      isReportObject(item) && !Array.isArray(item) ? item : { value: item }
    );
    const keys = [
      ...new Set(rows.flatMap((row) => reportEntries(row).map(([key]) => key))),
    ];
    const columns = keys.map((key) => ({
      key,
      header: key === 'value' ? reportLabel(field) : reportLabel(key),
      type: 'custom',
      render: (row) =>
        isReportObject(row[key]) ? (
          <details className="min-w-48 text-start">
            <summary className="cursor-pointer text-primary">
              عرض {reportLabel(key)}
            </summary>
            <div className="mt-3">
              <ReportResults value={row[key]} field={key} />
            </div>
          </details>
        ) : (
          displayValue(row[key], key)
        ),
    }));
    return <Table key={keys.join('|')} columns={columns} data={rows} />;
  }
  const entries = reportEntries(value);
  if (!entries.length)
    return (
      <p className="p-4 text-center text-gray-500">لا توجد بيانات لعرضها</p>
    );
  const scalars = entries.filter(([, item]) => !isReportObject(item));
  const sections = entries.filter(([, item]) => isReportObject(item));
  return (
    <div className="space-y-5">
      {scalars.length > 0 && (
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {scalars.map(([key, item]) => (
            <div
              key={key}
              className="rounded-lg border border-gray-200 bg-white p-4"
            >
              <dt className="text-sm text-gray-500">{reportLabel(key)}</dt>
              <dd className="mt-2 font-semibold">{displayValue(item, key)}</dd>
            </div>
          ))}
        </dl>
      )}
      {sections.map(([key, item]) => (
        <section key={key} className="space-y-3">
          <h2 className="font-semibold text-gray-800">{reportLabel(key)}</h2>
          <ReportResults value={item} field={key} />
        </section>
      ))}
    </div>
  );
};

export default ReportResults;
