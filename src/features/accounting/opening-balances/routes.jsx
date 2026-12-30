import { Translation } from 'react-i18next';
import { lazyPage } from '../../../shared/lib/lazy-page';
export const openingBalanceRoutes = [
  {
    path: '/opening-balance-batches',
    element: lazyPage(
      () => import('./opening-batches-page'),
      <Translation ns="accounting">
        {(t) => t('accounting:labels.loadingOpeningBalanceSetup')}
      </Translation>
    ),
  },
  {
    path: '/opening-balance-batches/new',
    element: lazyPage(
      () => import('./opening-batch-page'),
      <Translation ns="accounting">
        {(t) => t('accounting:labels.loadingNewBatch')}
      </Translation>
    ),
  },
  {
    path: '/opening-balance-batches/:id',
    element: lazyPage(
      () => import('./opening-batch-page'),
      <Translation ns="accounting">
        {(t) => t('accounting:labels.loadingBatchDetails')}
      </Translation>
    ),
  },
];
