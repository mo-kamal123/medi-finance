import { Translation } from 'react-i18next';
import { lazyPage } from '../../../../shared/lib/lazy-page';
export const suppliersRoutes = [
  {
    path: '/suppliers',
    element: lazyPage(
      () => import('../pages/suppliers-page'),
      <Translation ns="masterData">
        {(t) => t('labels.loadingSuppliers')}
      </Translation>
    ),
  },
  {
    path: '/suppliers/:id',
    element: lazyPage(
      () => import('../pages/supplier-details'),
      <Translation ns="masterData">
        {(t) => t('labels.loadingSupplierDetails')}
      </Translation>
    ),
  },
];
