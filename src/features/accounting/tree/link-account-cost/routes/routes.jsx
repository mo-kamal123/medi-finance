import { Translation } from 'react-i18next';
import { lazyPage } from '../../../../../shared/lib/lazy-page';
export const linkAccountCostRoutes = [
  {
    path: 'link',
    element: lazyPage(
      () => import('../pages/link-account-cost-center'),
      <Translation ns="accounting">
        {(t) => t('accounting:labels.loadingLinkingPage')}
      </Translation>
    ),
  },
];
