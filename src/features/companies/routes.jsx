import { lazyPage } from '../../shared/lib/lazy-page';
export const companiesRoutes = [
  {
    path: '/companies',
    element: lazyPage(
      () => import('./companies-page'),
      'جاري تحميل إدارة الشركات...'
    ),
  },
];
