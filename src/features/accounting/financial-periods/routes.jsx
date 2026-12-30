import { Translation } from 'react-i18next';
import { lazyPage } from '../../../shared/lib/lazy-page';
export const financialPeriodsRoutes = [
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
