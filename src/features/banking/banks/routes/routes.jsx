import { Translation } from 'react-i18next';
import { lazyPage } from '../../../../shared/lib/lazy-page';
export const banksRoutes = [
  {
    path: '/banks',
    element: lazyPage(
      () => import('../pages/banks-page'),
      <Translation ns="banking">{(t) => t('labels.loadingBanks')}</Translation>
    ),
  },
  {
    path: '/banks/new',
    element: lazyPage(
      () => import('../pages/new-bank'),
      <Translation ns="banking">
        {(t) => t('labels.loadingTheBankForm')}
      </Translation>
    ),
  },
  {
    path: '/banks/:id',
    element: lazyPage(
      () => import('../pages/bank-details'),
      <Translation ns="banking">
        {(t) => t('labels.loadingBankDetails')}
      </Translation>
    ),
  },
  {
    path: '/banks/:id/*',
    element: lazyPage(
      () => import('../pages/bank-details'),
      <Translation ns="banking">
        {(t) => t('labels.loadingBankDetails')}
      </Translation>
    ),
  },
];
