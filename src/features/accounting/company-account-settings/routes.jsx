import { Translation } from 'react-i18next';
import { lazyPage } from '../../../shared/lib/lazy-page';
export const companyAccountSettingsRoutes = [
  {
    path: '/company-account-settings',
    element: lazyPage(
      () => import('./company-account-settings-page'),
      <Translation ns="accountSettings">
        {(t) => t('labels.loadingAccountingSettings')}
      </Translation>
    ),
  },
];
