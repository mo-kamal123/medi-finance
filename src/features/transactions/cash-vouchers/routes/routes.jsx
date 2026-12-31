import { Translation } from 'react-i18next';
import { lazyPage } from '../../../../shared/lib/lazy-page';
const cashVouchersRoutes = [
  {
    path: '/cash-vouchers',
    element: lazyPage(
      () => import('../pages/cash-vouchers-page'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingReceiptAndPaymentVouchers')}
      </Translation>
    ),
  },
  {
    path: '/cash-vouchers/new',
    element: lazyPage(
      () => import('../pages/new-cash-voucher'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingTheVoucherForm')}
      </Translation>
    ),
  },
  {
    path: '/cash-vouchers/:id',
    element: lazyPage(
      () => import('../pages/cash-voucher-details'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingVoucherDetails')}
      </Translation>
    ),
  },
];
export default cashVouchersRoutes;
