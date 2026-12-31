import { Translation } from 'react-i18next';
import { lazyPage } from '../../../../shared/lib/lazy-page';
export const customersRoutes = [
  {
    path: '/customers',
    element: lazyPage(
      () => import('../pages/customers-page'),
      <Translation ns="masterData">
        {(t) => t('labels.loadingCustomers')}
      </Translation>
    ),
  },
  {
    path: '/customers/:id',
    element: lazyPage(
      () => import('../pages/customer-details'),
      <Translation ns="masterData">
        {(t) => t('labels.loadingCustomerDetails')}
      </Translation>
    ),
  },
];
