import { Translation } from 'react-i18next';
import { lazyPage } from '../../../../shared/lib/lazy-page';
export const entriesRoutes = [
  {
    path: '/entries',
    element: lazyPage(
      () => import('../pages/daily-entries'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingJournalEntries')}
      </Translation>
    ),
  },
  {
    path: '/entries/new',
    element: lazyPage(
      () => import('../pages/new-daily-entry'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingTheEntryForm')}
      </Translation>
    ),
  },
  {
    path: '/entries/:id',
    element: lazyPage(
      () => import('../pages/view-entry'),
      <Translation ns="transactions">
        {(t) => t('labels.loadingTheEntry')}
      </Translation>
    ),
  },
];
