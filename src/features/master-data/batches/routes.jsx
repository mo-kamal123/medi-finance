import { Translation } from 'react-i18next';
import { lazyPage } from '../../../shared/lib/lazy-page';
export const batchesRoutes = [
  {
    path: '/batches',
    element: lazyPage(
      () => import('./pages/batches-page'),
      <Translation ns="masterData">
        {(t) => t('labels.loadingBatches')}
      </Translation>
    ),
  },
  {
    path: '/batches/:batchNumber',
    element: lazyPage(
      () => import('./pages/batch-details-page'),
      <Translation ns="masterData">
        {(t) => t('labels.loadingBatchDetails')}
      </Translation>
    ),
  },
];
