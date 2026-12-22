import { lazyPage } from '../../../../../shared/lib/lazy-page';

export const trialBalanceRoutes = [
  {
    path: '/detailed-trial-balance',
    element: lazyPage(
      () => import('../pages/detailed-trial-balance-page'),
      'جاري تحميل ميزان المراجعة التفصيلي...'
    ),
  },
  {
    path: '/trial-balance',
    element: lazyPage(
      () => import('../pages/trial-balance-page'),
      'جاري تحميل ميزان المراجعة...'
    ),
  },
];
