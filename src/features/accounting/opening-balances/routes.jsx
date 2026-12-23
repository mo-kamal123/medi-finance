import { lazyPage } from '../../../shared/lib/lazy-page';
export const openingBalanceRoutes = [
  {
    path: '/opening-balance-batches',
    element: lazyPage(
      () => import('./opening-batches-page'),
      'جاري تحميل إعداد الأرصدة الافتتاحية...'
    ),
  },
  {
    path: '/opening-balance-batches/new',
    element: lazyPage(
      () => import('./opening-batch-page'),
      'جاري تحميل الدفعة الجديدة...'
    ),
  },
  {
    path: '/opening-balance-batches/:id',
    element: lazyPage(
      () => import('./opening-batch-page'),
      'جاري تحميل تفاصيل الدفعة...'
    ),
  },
];
