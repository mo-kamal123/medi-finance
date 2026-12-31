import { Translation } from 'react-i18next';
import { lazyPage } from '../../shared/lib/lazy-page';
export const userManagementRoutes = [
  {
    path: '/users/:id',
    element: lazyPage(
      () => import('./pages/user-form-page'),
      <Translation ns="userManagement">
        {(t) => t('labels.loadingUserDetails')}
      </Translation>
    ),
  },
  {
    path: '/users/new',
    element: lazyPage(
      () => import('./pages/user-form-page'),
      <Translation ns="userManagement">
        {(t) => t('labels.loadingTheUserForm')}
      </Translation>
    ),
  },
  {
    path: '/users',
    element: lazyPage(
      () => import('./pages/users-page'),
      <Translation ns="userManagement">
        {(t) => t('labels.loadingUsers')}
      </Translation>
    ),
  },
  {
    path: '/roles/new',
    element: lazyPage(
      () => import('./pages/role-form-page'),
      <Translation ns="userManagement">
        {(t) => t('labels.loadingTheRoleForm')}
      </Translation>
    ),
  },
  {
    path: '/roles/:id',
    element: lazyPage(
      () => import('./pages/role-form-page'),
      <Translation ns="userManagement">
        {(t) => t('labels.loadingRoleDetails')}
      </Translation>
    ),
  },
  {
    path: '/roles',
    element: lazyPage(
      () => import('./pages/roles-page'),
      <Translation ns="userManagement">
        {(t) => t('labels.loadingRoles')}
      </Translation>
    ),
  },
];
