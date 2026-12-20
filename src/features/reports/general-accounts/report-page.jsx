import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Download } from 'lucide-react';
import Breadcrumb from '../../../shared/ui/breadcrumb';
import PageLoader from '../../../shared/ui/page-loader';
import ReportFilters from './report-filters';
import ReportResults from './report-results';
import SearchableSelect from '../../../shared/ui/searchable-select';
import { getGeneralAccountReport } from './reports.api';
import {
  getInitialReportFilters,
  validateReportFilters,
  resolveReport,
  buildReportRequest,
} from './report-catalog';
import { getReportPagination } from './report-data';

const ReportPage = ({
  report,
  FiltersComponent,
  onExport,
  isExporting = false,
}) => {
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState(() =>
    getInitialReportFilters(
      report,
      new Date(),
      Object.fromEntries(searchParams)
    )
  );
  const [applied, setApplied] = useState(() =>
    searchParams.size > 0 && !validateReportFilters(report, filters)
      ? filters
      : null
  );
  const [validation, setValidation] = useState('');
  const activeReport = resolveReport(report, filters);
  const changeFilter = (field, value) => {
    setValidation('');
    setFilters((previous) => ({
      ...previous,
      [field]: value,
      pageNumber: 1,
      ...(field === 'costCenterId' &&
      activeReport.fields.includes('filterByCostCenter')
        ? { filterByCostCenter: Boolean(value) }
        : {}),
      ...Object.fromEntries(
        (report.resetOnChange?.[field] ?? []).map((key) => [key, ''])
      ),
    }));
    if (field === report.modeField) setApplied(null);
  };
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ['general-account-report', report.id, applied],
    queryFn: ({ signal }) => getGeneralAccountReport(report, applied, signal),
    enabled: applied !== null,
  });
  const pagination = getReportPagination(
    data,
    applied?.pageNumber ?? 1,
    applied?.pageSize ?? 25
  );
  const appliedReport = applied ? resolveReport(report, applied) : null;
  const submit = (event) => {
    event.preventDefault();
    const message = validateReportFilters(report, filters);
    setValidation(message);
    if (message) return;
    const next = { ...filters, pageNumber: 1 };
    if (JSON.stringify(next) === JSON.stringify(applied)) refetch();
    else setApplied(next);
  };
  const buttonClass =
    'rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50';
  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[
          { label: 'التقارير' },
          { label: report.groupTitle ?? 'الحسابات العامة' },
          { label: report.title },
        ]}
      />
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-6">
        <BookOpen className="text-primary" size={24} />
        <h1 className="text-2xl font-bold text-gray-900">{report.title}</h1>
        {(report.modes || onExport) && (
          <div className="ms-auto flex w-full flex-wrap items-end gap-3 sm:w-auto">
            {report.modes && (
              <div className="w-full sm:w-72">
                <SearchableSelect
                  label={report.modeLabel ?? 'نوع العرض'}
                  value={filters[report.modeField] ?? report.defaultMode}
                  options={report.modes}
                  onChange={(event) =>
                    changeFilter(report.modeField, event.target.value)
                  }
                />
              </div>
            )}
            {onExport && (
              <button
                type="button"
                className={`${buttonClass} flex items-center gap-2`}
                disabled={
                  !applied || isFetching || isExporting || Boolean(error)
                }
                onClick={() =>
                  onExport(buildReportRequest(report, applied).params)
                }
              >
                <Download size={16} />
                {isExporting ? 'جاري التصدير...' : 'تصدير Excel'}
              </button>
            )}
          </div>
        )}
      </div>
      {report.description && (
        <p className="text-sm text-gray-600">{report.description}</p>
      )}
      <form
        onSubmit={submit}
        className="space-y-4 rounded-xl border border-gray-200 bg-white p-5"
      >
        {FiltersComponent ? (
          <FiltersComponent
            report={activeReport}
            onChange={changeFilter}
            filters={filters}
            setFilters={(update) =>
              setFilters((previous) => ({
                ...(typeof update === 'function' ? update(previous) : update),
                [report.modeField]: previous[report.modeField],
              }))
            }
          />
        ) : (
          <ReportFilters
            report={activeReport}
            filters={filters}
            onChange={changeFilter}
          />
        )}
        {activeReport.required?.includes('accountId') && (
          <p className="text-sm text-gray-500">اختر الحساب لعرض كشف الحساب.</p>
        )}
        {validation && (
          <p role="alert" className="text-sm text-red-600">
            {validation}
          </p>
        )}
        <div className="flex gap-3">
          <button type="submit" disabled={isFetching} className={buttonClass}>
            {isFetching ? 'جاري التحميل...' : 'عرض التقرير'}
          </button>
          <button
            type="button"
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm"
            onClick={() => {
              setFilters(getInitialReportFilters(report));
              setApplied(null);
              setValidation('');
            }}
          >
            إعادة تعيين
          </button>
        </div>
      </form>
      {isFetching ? (
        <PageLoader label="جاري تحميل التقرير..." />
      ) : error ? (
        <div
          role="alert"
          className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700"
        >
          <p>
            {error.response?.data?.message ||
              error.message ||
              'تعذر تحميل التقرير'}
          </p>
          <button
            type="button"
            className={buttonClass}
            onClick={() => refetch()}
          >
            إعادة المحاولة
          </button>
        </div>
      ) : applied ? (
        <div className="space-y-4">
          {report.modes && (
            <h2 className="font-semibold text-gray-800">
              {resolveReport(report, applied).label}
            </h2>
          )}
          <ReportResults value={data} />
        </div>
      ) : (
        <p className="p-6 text-center text-gray-500">
          حدد الفلاتر ثم اضغط عرض التقرير
        </p>
      )}
      {appliedReport?.paginated && applied && data && !error && (
        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            className={buttonClass}
            disabled={isFetching || applied.pageNumber <= 1}
            onClick={() =>
              setApplied((previous) => ({
                ...previous,
                pageNumber: previous.pageNumber - 1,
              }))
            }
          >
            السابق
          </button>
          <span>
            صفحة {applied.pageNumber}
            {pagination.total != null ? ` — إجمالي ${pagination.total}` : ''}
          </span>
          <button
            type="button"
            className={buttonClass}
            disabled={isFetching || !pagination.hasNext}
            onClick={() =>
              setApplied((previous) => ({
                ...previous,
                pageNumber: previous.pageNumber + 1,
              }))
            }
          >
            التالي
          </button>
        </div>
      )}
    </div>
  );
};

export default ReportPage;
