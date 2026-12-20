import { lazyPage } from '../../../shared/lib/lazy-page';

export const financialClosingsRoutes = [
  {
    path: '/financial-closings',
    element: lazyPage(
      () => import('./financial-closings-page'),
      'جاري تحميل الإقفالات المالية...'
    ),
  },
];
