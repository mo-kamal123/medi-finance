import { lazyPage } from '../../../shared/lib/lazy-page';
import { useLocation } from 'react-router-dom';
import ReportRedirect from './report-redirect';
import { generalAccountReports, reportRouteAliases } from './report-catalog';

export const generalAccountsRoutes = [
  ...generalAccountReports
    .filter((report) => !report.existing)
    .map((report) => ({
      path: `/${report.id}`,
      element: lazyPage(async () => {
        const { default: ReportPage } = await import('./report-page');
        return {
          default: function BoundReportPage() {
            const { search } = useLocation();
            return (
              <ReportPage key={`${report.id}:${search}`} report={report} />
            );
          },
        };
      }, `جاري تحميل ${report.title}...`),
    })),
  ...reportRouteAliases.map((alias) => ({
    path: `/${alias.id}`,
    element: <ReportRedirect alias={alias} />,
  })),
];
