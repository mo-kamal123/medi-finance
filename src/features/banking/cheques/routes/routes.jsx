import { Translation } from 'react-i18next';
import { lazyPage } from '../../../../shared/lib/lazy-page';
const chequesRoutes = [
  {
    path: '/cheques',
    element: lazyPage(
      () => import('../pages/cheques-page'),
      <Translation ns="banking">
        {(t) => t('labels.loadingCheques')}
      </Translation>
    ),
  },
  {
    path: '/cheques/new',
    element: lazyPage(
      () => import('../pages/new-cheque'),
      <Translation ns="banking">
        {(t) => t('labels.loadingTheChequeForm')}
      </Translation>
    ),
  },
  {
    path: '/cheques/:id',
    element: lazyPage(
      () => import('../pages/cheque-details'),
      <Translation ns="banking">
        {(t) => t('labels.loadingChequeDetails')}
      </Translation>
    ),
  },
];
export default chequesRoutes;
