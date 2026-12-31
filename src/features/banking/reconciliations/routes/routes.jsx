import { Translation } from 'react-i18next';
import { lazyPage } from '../../../../shared/lib/lazy-page';
export const reconciliationsRoutes = [
  {
    path: '/reconciliations/new',
    element: lazyPage(
      () => import('../pages/new-reconciliation-page'),
      <Translation ns="banking">
        {(t) => t('labels.loadingTheReconciliationForm')}
      </Translation>
    ),
  },
  {
    path: '/reconciliations',
    element: lazyPage(
      () => import('../pages/reconciliations-page'),
      <Translation ns="banking">
        {(t) => t('labels.loadingReconciliations')}
      </Translation>
    ),
  },
  {
    path: '/reconciliations/:id',
    element: lazyPage(
      () => import('../pages/reconciliation-details-page'),
      <Translation ns="banking">
        {(t) => t('labels.loadingReconciliationDetails')}
      </Translation>
    ),
  },
];
