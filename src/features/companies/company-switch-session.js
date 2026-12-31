import { userManagementT } from '../user-management/user-management-i18n.js';
import { store } from '../../app/store/store';
import { setCredentials } from '../auth/store/auth-slice';
import { validateCompanySwitch } from './companies.utils';
export const applyCompanySwitch = async (
  response,
  { previousToken, queryClient, navigate }
) => {
  const result = validateCompanySwitch(response, response?.company?.companyID);
  const assertCurrentSession = () => {
    if (
      !previousToken ||
      localStorage.getItem('token') !== previousToken ||
      store.getState().auth.token !== previousToken
    )
      throw new Error(
        userManagementT(
          'userManagement:labels.yourSignInSessionChangedTrySwitchingCompanyAgain'
        )
      );
  };
  assertCurrentSession();
  if (result.token === previousToken)
    throw new Error(
      userManagementT(
        'userManagement:labels.theServerDidNotReturnANewSessionForThe'
      )
    );
  await queryClient.cancelQueries();
  assertCurrentSession();
  localStorage.setItem('token', result.token);
  store.dispatch(
    setCredentials({
      user: store.getState().auth.user,
      token: result.token,
    })
  );
  // Token-keyed RootLayout remounts with a fresh client and reloads /Auth/me
  // and /companies/current. Leave any record URL from the previous company.
  try {
    navigate('/', {
      replace: true,
    });
  } finally {
    queryClient.clear();
  }
  return result.company;
};
