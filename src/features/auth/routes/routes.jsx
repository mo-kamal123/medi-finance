import { lazyPage } from '../../../shared/lib/lazy-page';

import LoginLoadingLabel from '../components/login-loading-label';

export const authRoutes = [
  {
    index: true,
    element: lazyPage(() => import('../pages/login'), <LoginLoadingLabel />),
  },
];
