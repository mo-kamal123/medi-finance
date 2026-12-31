import { Translation } from 'react-i18next';
import { companiesRoutes } from '../../features/companies/routes';
import { createBrowserRouter } from 'react-router-dom';
import { lazyPage } from '../../shared/lib/lazy-page';
import { authRoutes } from '../../features/auth/routes/routes';
import { accountingRoutes } from '../../features/accounting/routes';
import { bankingRoutes } from '../../features/banking/routes';
import { masterDataRoutes } from '../../features/master-data/routes';
import { transactionsRoutes } from '../../features/transactions/routes';
import { reportsRoutes } from '../../features/reports/routes';
import { userManagementRoutes } from '../../features/user-management/routes';
import RouteErrorPage from '../../shared/ui/route-error-page';

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    children: [
      {
        path: '/auth',
        element: lazyPage(
          () => import('../layouts/auth-layout'),
          <Translation ns="common">
            {(t) => t('status.loadingLogin')}
          </Translation>
        ),
        children: [...authRoutes],
      },
      {
        path: '/',
        element: lazyPage(
          () => import('../layouts/root-layout'),
          <Translation ns="common">{(t) => t('status.loadingApp')}</Translation>
        ),
        children: [
          {
            index: true,
            element: lazyPage(
              () => import('../../features/dashboard/pages/home'),
              <Translation ns="common">
                {(t) => t('status.loadingHome')}
              </Translation>
            ),
          },
          // accounting routes
          ...accountingRoutes,

          // banking routes
          ...bankingRoutes,

          // master data routes
          ...masterDataRoutes,

          // transactions routes
          ...transactionsRoutes,

          // reports routes
          ...reportsRoutes,
          ...userManagementRoutes,
          ...companiesRoutes,
        ],
      },
    ],
  },
]);
