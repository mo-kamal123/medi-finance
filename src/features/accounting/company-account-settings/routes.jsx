import { lazyPage } from '../../../shared/lib/lazy-page';

export const companyAccountSettingsRoutes = [
  {
    path: '/company-account-settings',
    element: lazyPage(
      () => import('./company-account-settings-page'),
      'جاري تحميل الإعدادات المحاسبية...'
    ),
  },
];
