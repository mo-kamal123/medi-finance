import { useTranslation as useUserManagementTranslation } from 'react-i18next';
import { getCompanies } from '../../companies/companies.api';
import { isSuperAdmin } from '../../auth/authorization';
import { useAuthProfile } from '../../auth/auth-profile-context';
import { getErrorMessage } from '../../../shared/lib/toast';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Breadcrumb from '../../../shared/ui/breadcrumb';
import PageLoader from '../../../shared/ui/page-loader';
import { getRoles } from '../api/roles.api';
import { createUser, updateUser } from '../api/users.api';
import UserForm from '../components/user-form';
import UserPageHeader from '../components/user-page-header';
import { useUser } from '../hooks/users.queries';
const UserFormPage = () => {
  const { t: managementT } = useUserManagementTranslation('userManagement');
  const { id } = useParams();
  const admin = isSuperAdmin(useAuthProfile());
  const companies = useQuery({
    queryKey: ['companies', 'list'],
    queryFn: ({ signal }) => getCompanies(signal),
    enabled: admin && !id,
  });
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useUser(id);
  const roles = useQuery({
    queryKey: ['roles'],
    queryFn: ({ signal }) => getRoles(signal),
  });
  const save = async (values) => {
    if (id) await updateUser(id, values);
    else
      await createUser(values, {
        allowCompanySelection: admin,
      });
    void queryClient.invalidateQueries({
      queryKey: ['users'],
    });
    navigate('/users', {
      replace: true,
      state: {
        notice: id
          ? managementT('labels.userDetailsUpdated')
          : managementT('labels.userCreated'),
      },
    });
  };
  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[
          {
            label: managementT('labels.userManagement'),
          },
          {
            label: managementT('labels.users'),
            to: '/users',
          },
          {
            label: id
              ? managementT('labels.editUser')
              : managementT('labels.addNewUser'),
          },
        ]}
      />
      {user.isLoading || roles.isLoading ? (
        <PageLoader label={managementT('labels.loadingUserDetailsAndRoles')} />
      ) : (id && !user.data) || !roles.data ? (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
          {managementT('labels.unableToLoadUserDetailsOrRoles')}
          <button
            type="button"
            className="mx-3 underline"
            onClick={() => {
              if (id && !user.data) void user.refetch();
              if (!roles.data) void roles.refetch();
            }}
          >
            {managementT('labels.retry')}
          </button>
          <Link to="/users" className="underline">
            {managementT('labels.backToUsers')}
          </Link>
        </div>
      ) : (
        <>
          <UserPageHeader user={user.data} />
          {admin && !id && companies.isError && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {getErrorMessage(
                companies.error,
                managementT(
                  'labels.unableToLoadCompaniesLeaveTheCompanyBlankToCreate'
                )
              )}{' '}
              <button
                type="button"
                className="underline"
                onClick={() => companies.refetch()}
              >
                {managementT('labels.retry')}
              </button>
            </p>
          )}
          <UserForm
            key={id ?? 'new'}
            user={user.data}
            roles={roles.data}
            allowCompanySelection={admin && !id}
            companies={companies.data ?? []}
            companiesLoading={companies.isFetching}
            onSave={save}
          />
        </>
      )}
    </div>
  );
};
export default UserFormPage;
