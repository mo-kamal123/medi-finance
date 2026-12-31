import { Translation } from 'react-i18next';
// Invoice route definitions (lazy-loaded).

import { lazyPage } from '../../../../../shared/lib/lazy-page';
const InvoicesRoutes = [
  {
    path: '/general-invoices',
    element: lazyPage(
      () => import('../../general-invoices/invoices-page'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingGeneralInvoices')}
      </Translation>
    ),
  },
  {
    path: '/general-invoices/new',
    element: lazyPage(
      () => import('../../general-invoices/new-invoice'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingTheGeneralInvoiceForm')}
      </Translation>
    ),
  },
  {
    path: '/suppliers-invoices',
    element: lazyPage(
      () => import('../../suppliers-invoices/invoices-page'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingInvoices')}
      </Translation>
    ),
  },
  {
    path: '/customers-invoices',
    element: lazyPage(
      () => import('../../customers-invoices/invoices-page'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingInvoices')}
      </Translation>
    ),
  },
  {
    path: '/batches-invoices',
    element: lazyPage(
      () => import('../../batch-invoices/batch-invoices-page'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingClaimInvoices')}
      </Translation>
    ),
  },
  {
    path: '/customers-invoices/new',
    element: lazyPage(
      () => import('../../customers-invoices/new-invoice'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingTheInvoiceForm')}
      </Translation>
    ),
  },
  {
    path: '/suppliers-invoices/new',
    element: lazyPage(
      () => import('../../suppliers-invoices/new-invoice'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingTheInvoiceForm')}
      </Translation>
    ),
  },
  {
    path: '/batches-invoices/new',
    element: lazyPage(
      () => import('../../batch-invoices/new-batch-invoice'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingTheClaimInvoiceForm')}
      </Translation>
    ),
  },
  {
    path: '/invoices/edit/:id',
    element: lazyPage(
      () => import('../pages/edit-invoice'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingTheInvoice')}
      </Translation>
    ),
  },
  {
    path: '/invoices/:id',
    element: lazyPage(
      () => import('../pages/edit-invoice'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingTheInvoice')}
      </Translation>
    ),
  },
];
export default InvoicesRoutes;
