import { Translation } from 'react-i18next';
import { lazyPage } from '../../shared/lib/lazy-page';
export const companiesRoutes = [
  {
    path: '/companies',
    element: lazyPage(
      () => import('./companies-page'),
      <Translation ns="userManagement">
        {(t) => t('labels.loadingCompanyManagement')}
      </Translation>
    ),
  },
];
