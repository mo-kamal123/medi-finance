import { Translation } from 'react-i18next';
import { lazyPage } from '../../../../shared/lib/lazy-page';
const CommercialPapersRoutes = [
  {
    path: '/commercial-papers',
    element: lazyPage(
      () => import('../pages/receivable-commercial-papers'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingCommercialPapers')}
      </Translation>
    ),
  },
  {
    path: '/commercial-papers/receivable',
    element: lazyPage(
      () => import('../pages/receivable-commercial-papers'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingNotesReceivable')}
      </Translation>
    ),
  },
  {
    path: '/commercial-papers/payable',
    element: lazyPage(
      () => import('../pages/payable-commercial-papers'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingNotesPayable')}
      </Translation>
    ),
  },
  {
    path: '/commercial-papers/receivable/new',
    element: lazyPage(
      () => import('../pages/new-receivable-commercial-paper'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingTheNoteReceivableForm')}
      </Translation>
    ),
  },
  {
    path: '/commercial-papers/payable/new',
    element: lazyPage(
      () => import('../pages/new-payable-commercial-paper'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingTheNotePayableForm')}
      </Translation>
    ),
  },
  {
    path: '/commercial-papers/:id',
    element: lazyPage(
      () => import('../pages/edit-commercial-paper'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingCommercialPaperDetails')}
      </Translation>
    ),
  },
  {
    path: '/commercial-papers/edit/:id',
    element: lazyPage(
      () => import('../pages/edit-commercial-paper'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingCommercialPaperDetails')}
      </Translation>
    ),
  },
];
export default CommercialPapersRoutes;
