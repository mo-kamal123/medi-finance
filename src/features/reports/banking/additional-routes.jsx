import { useLocation } from 'react-router-dom';
import { lazyPage } from '../../../shared/lib/lazy-page';
import { additionalBankReports } from './report-catalog';

export const additionalBankReportsRoutes = additionalBankReports.map(
  (report) => ({
    path: `/${report.id}`,
    element: lazyPage(async () => {
      const [{ default: ReportPage }, { default: BankReportFilters }] =
        await Promise.all([
          import('../general-accounts/report-page'),
          import('./components/bank-report-filters'),
        ]);
      return {
        default: function BoundBankReport() {
          const { search } = useLocation();
          return (
            <ReportPage
              key={`${report.id}:${search}`}
              report={report}
              FiltersComponent={BankReportFilters}
            />
          );
        },
      };
    }, `جاري تحميل ${report.title}...`),
  })
);
