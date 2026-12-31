import { Translation } from 'react-i18next';
import { lazyPage } from '../../../../shared/lib/lazy-page';
export const cashTransactionsRoutes = [
  {
    path: '/cash-transactions',
    element: lazyPage(
      () => import('../pages/cash-transactions-page'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingCashTransactions')}
      </Translation>
    ),
  },
  {
    path: '/cash-transactions/new',
    element: lazyPage(
      () => import('../pages/new-cash-transaction'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingTheCashTransactionForm')}
      </Translation>
    ),
  },
  {
    path: '/cash-transactions/:id',
    element: lazyPage(
      () => import('../pages/edit-cash-transaction'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingCashTransactionDetails')}
      </Translation>
    ),
  },
];
