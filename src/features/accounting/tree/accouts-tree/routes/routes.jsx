import { Translation } from 'react-i18next';
import { lazyPage } from '../../../../../shared/lib/lazy-page';
export const accountsTreeRoutes = [
  {
    path: 'accounts-tree',
    element: lazyPage(
      () => import('../pages/AccountsTree'),
      <Translation ns="accounting">
        {(t) => t('accounting:labels.loadingChartOfAccounts')}
      </Translation>
    ),
  },
  {
    path: 'accounts-tree/:id',
    element: lazyPage(
      () => import('../pages/update-account'),
      <Translation ns="accounting">
        {(t) => t('accounting:labels.loadingAccount')}
      </Translation>
    ),
  },
  {
    path: 'accounts-tree/new',
    element: lazyPage(
      () => import('../pages/new-account'),
      <Translation ns="accounting">
        {(t) => t('accounting:labels.loadingAccountForm')}
      </Translation>
    ),
  },
];
