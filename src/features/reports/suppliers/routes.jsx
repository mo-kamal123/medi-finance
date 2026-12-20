import { useLocation, useOutletContext } from 'react-router-dom';
import { lazyPage } from '../../../shared/lib/lazy-page';
import { supplierReports } from './report-catalog';

export const supplierReportsRoutes = supplierReports.map((report) => ({
  path: `/${report.id}`,
  element: lazyPage(async () => {
    const [{ default: ReportPage }, { default: SupplierReportFilters }] =
      await Promise.all([
        import('../general-accounts/report-page'),
        import('./supplier-report-filters'),
      ]);
    return {
      default: function BoundSupplierReport() {
        const { search } = useLocation();
        const permissions = useOutletContext();
        const modes = report.modes?.filter(
          (mode) =>
            !mode.resource || permissions?.[mode.resource]?.View === true
        );
        if (report.modes && !modes.length)
          return (
            <p role="alert" className="p-6 text-red-600">
              لا تملك صلاحية عرض هذا التقرير.
            </p>
          );
        const scopedReport = modes
          ? {
              ...report,
              modes,
              defaultMode: modes.some(
                (mode) => mode.value === report.defaultMode
              )
                ? report.defaultMode
                : modes[0].value,
            }
          : report;
        return (
          <ReportPage
            key={`${report.id}:${search}:${modes?.map((mode) => mode.value).join(',') ?? ''}`}
            report={scopedReport}
            FiltersComponent={SupplierReportFilters}
          />
        );
      },
    };
  }, `جاري تحميل ${report.title}...`),
}));
