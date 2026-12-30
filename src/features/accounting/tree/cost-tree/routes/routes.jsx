import { Translation } from 'react-i18next';
import { lazyPage } from '../../../../../shared/lib/lazy-page';
const costCenterRoutes = [
  {
    path: 'cost-tree',
    element: lazyPage(
      () => import('../pages/cost-center-tree'),
      <Translation ns="accounting">
        {(t) => t('accounting:labels.loadingCostCenterTree')}
      </Translation>
    ),
  },
  {
    path: 'cost-tree/:id',
    element: lazyPage(
      () => import('../pages/update-cost'),
      <Translation ns="accounting">
        {(t) => t('accounting:labels.loadingCostCenter')}
      </Translation>
    ),
  },
  {
    path: 'cost-tree/new',
    element: lazyPage(
      () => import('../pages/new-cost'),
      <Translation ns="accounting">
        {(t) => t('accounting:labels.loadingCostCenterForm')}
      </Translation>
    ),
  },
];
export default costCenterRoutes;
