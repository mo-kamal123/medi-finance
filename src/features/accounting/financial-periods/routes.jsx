import { Translation } from 'react-i18next';
import { lazyPage } from '../../../shared/lib/lazy-page';
export const financialPeriodsRoutes = [
  ...['new', ':id', ':id/edit'].map((path) => ({
    path: `/financial-periods/${path}`,
    element: lazyPage(
      () => import('./financial-period-form-page'),
      <Translation ns="accounting">
        {(t) => t('accounting:labels.loadingPeriodDetails')}
      </Translation>
    ),
  })),
  {
    path: '/financial-periods',
    element: lazyPage(
      () => import('./financial-periods-page'),
      <Translation ns="accounting">
        {(t) => t('accounting:labels.loadingFinancialPeriods')}
      </Translation>
    ),
  },
];
