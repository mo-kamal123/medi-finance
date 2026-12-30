import { Translation } from 'react-i18next';
import { lazyPage } from '../../../shared/lib/lazy-page';
export const financialClosingsRoutes = [
  {
    path: '/financial-closings',
    element: lazyPage(
      () => import('./financial-closings-page'),
      <Translation ns="accounting">
        {(t) => t('accounting:labels.loadingFinancialClosings')}
      </Translation>
    ),
  },
];
