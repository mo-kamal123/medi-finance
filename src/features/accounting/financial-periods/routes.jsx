import { lazyPage } from '../../../shared/lib/lazy-page';
export const financialPeriodsRoutes = [
  {
    path: '/financial-periods',
    element: lazyPage(
      () => import('./financial-periods-page'),
      'جاري تحميل الفترات المالية...'
    ),
  },
];
