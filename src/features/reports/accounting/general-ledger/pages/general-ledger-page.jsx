import PageHeading from '../../../../../shared/ui/page-heading';
import Breadcrumb from '../../../../../shared/ui/breadcrumb';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Download } from 'lucide-react';
import SearchableSelect from '../../../../../shared/ui/searchable-select';
import ReportResults from '../../../general-accounts/report-results';
import {
  generalAccountReports,
  getInitialReportFilters,
  validateReportFilters,
  buildReportRequest,
} from '../../../general-accounts/report-catalog';
import { getGeneralLedgerEntries } from '../utils/general-ledger-filters.utils';
import { useGeneralLedger } from '../hooks/general-ledger.queries';
import { useGeneralLedgerExport } from '../hooks/use-general-ledger-export';
import GeneralLedgerTable from '../components/general-ledger-table';
import GeneralLedgerFilter from '../components/general-ledger-filter';
import { DEFAULT_GENERAL_LEDGER_FILTERS } from '../utils/general-ledger-filters.utils';
import { buildGeneralLedgerQueryParams } from '../utils/general-ledger-filters.utils';

const report = generalAccountReports.find(
  (item) => item.id === 'general-ledger'
);

const GeneralLedgerReport = ({ searchParams }) => {
  const [filters, setFilters] = useState(() => ({
    ...DEFAULT_GENERAL_LEDGER_FILTERS,
    ...getInitialReportFilters(
      report,
      new Date(),
      Object.fromEntries(searchParams)
    ),
  }));

  const validation = validateReportFilters(report, filters);
  const queryParams = useMemo(() => {
    if (validation) return {};
    const params = buildReportRequest(report, filters).params;
    const dates = buildGeneralLedgerQueryParams(filters);
    return {
      ...params,
      ...(dates.fromDate ? { fromDate: dates.fromDate } : {}),
      ...(dates.toDate ? { toDate: dates.toDate } : {}),
    };
  }, [filters, validation]);
  const hasFilters = Object.keys(queryParams).some((key) => key !== 'viewMode');
  const canLoad = hasFilters && !validation;
  const { data, isLoading, isFetching, error, refetch } = useGeneralLedger(
    queryParams,
    {
      enabled: canLoad,
    }
  );
  const { handleExport, isExporting } = useGeneralLedgerExport();

  const entries = useMemo(
    () => (canLoad && !error ? getGeneralLedgerEntries(data) : []),
    [canLoad, error, data]
  );

  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[
          { label: 'التقارير' },
          { label: 'الحسابات العامة' },
          { label: 'دفتر الأستاذ العام' },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-6">
        <div>
          <PageHeading icon={<BookOpen size={20} />}>
            <h1 className="text-2xl font-bold text-gray-900">
              دفتر الأستاذ العام
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              عرض الحركات المحاسبية مجمعة حسب الحساب مع الرصيد
            </p>
          </PageHeading>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-64">
            <SearchableSelect
              label="نوع العرض"
              value={filters.viewMode}
              options={report.modes}
              onChange={(event) =>
                setFilters((previous) => ({
                  ...previous,
                  viewMode: event.target.value,
                }))
              }
            />
          </div>
          <button
            type="button"
            onClick={() => canLoad && handleExport(queryParams)}
            disabled={!canLoad || isFetching || Boolean(error) || isExporting}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            <Download size={16} />
            {isExporting ? 'جاري التصدير...' : 'تصدير إكسل'}
          </button>
        </div>
      </div>

      <GeneralLedgerFilter
        filters={filters}
        setFilters={(update) =>
          setFilters((previous) => ({
            ...(typeof update === 'function' ? update(previous) : update),
            viewMode: previous.viewMode,
          }))
        }
      />
      {validation && (
        <p role="alert" className="text-sm text-red-700">
          {validation}
        </p>
      )}

      <div className="overflow-hidden rounded-xl">
        {canLoad ? (
          error ? (
            <div
              role="alert"
              className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-700"
            >
              <p>
                {error.response?.data?.message ||
                  'تعذر تحميل دفتر الأستاذ العام'}
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                className="text-primary underline"
              >
                إعادة المحاولة
              </button>
            </div>
          ) : filters.viewMode === 'Balances' && !isLoading ? (
            <ReportResults value={data} />
          ) : (
            <GeneralLedgerTable
              key={JSON.stringify(queryParams)}
              data={entries}
              loading={isLoading}
            />
          )
        ) : (
          <div className="rounded-xl border border-gray-100 bg-white p-6 text-center text-gray-500">
            {filters.viewMode === 'Statement'
              ? 'اختر الحساب لعرض كشف الحساب'
              : 'اختر فلترًا واحدًا على الأقل لعرض دفتر الأستاذ العام'}
          </div>
        )}
      </div>
    </div>
  );
};

const GeneralLedgerPage = () => {
  const [searchParams] = useSearchParams();
  return (
    <GeneralLedgerReport
      key={searchParams.toString()}
      searchParams={searchParams}
    />
  );
};

export default GeneralLedgerPage;
