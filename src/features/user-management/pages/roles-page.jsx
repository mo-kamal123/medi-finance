import { userManagementT } from '../user-management-i18n.js';
import { useTranslation as useUserManagementTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Plus, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getRoles } from '../api/roles.api';
import ManagementTablePage from '../components/management-table-page';
import StatusBadge from '../components/status-badge';
const columns = [
  {
    get header() {
      return userManagementT('userManagement:labels.role');
    },
    key: 'name',
    type: 'custom',
    render: (role) => (
      <Link
        to={`/roles/${encodeURIComponent(role.id)}`}
        className="inline-flex items-center gap-2 rounded-lg px-2 py-1 font-medium text-primary hover:bg-primary/10 hover:underline"
      >
        <ShieldCheck size={16} className="shrink-0" aria-hidden="true" />
        <bdi>{role.name}</bdi>
      </Link>
    ),
  },
  {
    get header() {
      return userManagementT('userManagement:labels.description');
    },
    key: 'description',
  },
  {
    get header() {
      return userManagementT('userManagement:labels.permissionCount');
    },
    key: 'permissionCount',
  },
  {
    get header() {
      return userManagementT('userManagement:labels.userCount');
    },
    key: 'userCount',
  },
  {
    get header() {
      return userManagementT('userManagement:labels.status');
    },
    key: 'status',
    type: 'custom',
    render: (row) => <StatusBadge status={row.status} />,
  },
];
const RolesPage = () => {
  const { t: managementT } = useUserManagementTranslation('userManagement');
  const {
    data = [],
    isFetching,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['roles'],
    queryFn: ({ signal }) => getRoles(signal),
  });
  return (
    <ManagementTablePage
      title={managementT('labels.roles')}
      headerIcon={<ShieldCheck size={20} />}
      description={managementT('labels.viewUserRolesAndTheirPermissionCounts')}
      data={data}
      columns={columns}
      headerAction={
        <Link
          to="/roles/new"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 font-medium text-white hover:bg-primary/90"
        >
          <Plus size={18} aria-hidden="true" />
          {managementT('labels.addNewRole')}
        </Link>
      }
      searchKeys={['name', 'description']}
      searchPlaceholder={managementT('labels.searchByRoleNameOrDescription')}
      isDemo={false}
      loading={isFetching}
      error={isError}
      errorMessage={managementT('labels.unableToLoadRoles')}
      onRetry={refetch}
    />
  );
};
export default RolesPage;
