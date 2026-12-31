import { Translation } from 'react-i18next';
import { accountingReportsRoutes } from './accounting/routes';
import { bankingReportsRoutes } from './banking/routes';
import { financialStatementsRoutes } from './financial-statements/routes';
import { lazyPage } from '../../shared/lib/lazy-page';
import { generalAccountsRoutes } from './general-accounts/routes';
import { supplierReportsRoutes } from './suppliers/routes';
export const reportsRoutes = [
  ...supplierReportsRoutes,
  ...generalAccountsRoutes,
  ...accountingReportsRoutes,
  ...financialStatementsRoutes,
  ...bankingReportsRoutes,
  {
    path: '/consumption-report',
    element: lazyPage(
      () => import('./consumption/pages/consumption-report-page'),
      <Translation ns="accountingReports">
        {(t) => t('labels.loadingTheConsumptionReport')}
      </Translation>
    ),
  },
];
