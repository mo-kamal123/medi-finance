import { userManagementT } from '../user-management-i18n.js';
import {
  buildCreateUserPayload,
  buildUpdateUserPayload,
} from './user-payloads';
import { axiosInstance } from '../../../app/api/axiosInstance';
export const mapUser = (user) => ({
  ...user,
  id: String(user.userID),
  name:
    [user.firstName, user.lastName].filter(Boolean).join(' ') ||
    user.fullName ||
    '',
  status: user.isActive ? 'active' : 'inactive',
});
export const getUsers = async (
  { searchTerm, isActive, pageNumber = 1, pageSize = 10 } = {},
  signal
) => {
  const { data } = await axiosInstance.get('/Users', {
    params: {
      searchTerm,
      isActive,
      pageNumber,
      pageSize,
    },
    signal,
  });
  return {
    items: (Array.isArray(data.data) ? data.data : []).map(mapUser),
    totalCount: data.totalCount ?? 0,
    pageNumber: data.pageNumber ?? pageNumber,
    pageSize: data.pageSize ?? pageSize,
    totalPages: data.totalPages ?? 1,
  };
};
const userPath = (id) => `/users/${encodeURIComponent(id)}`;
export const getUser = async (id, signal) => {
  const { data } = await axiosInstance.get(userPath(id), {
    signal,
  });
  const user = data?.data ?? data;
  return user ? mapUser(user) : null;
};
const checkedResponse = (response) => {
  if (response.data?.success === false)
    throw Object.assign(
      new Error(
        response.data.message ||
          userManagementT('userManagement:labels.unableToSaveTheUser')
      ),
      {
        response,
      }
    );
  return response;
};
export const createUser = async (
  values,
  { allowCompanySelection = false } = {}
) =>
  checkedResponse(
    await axiosInstance.post(
      '/users',
      buildCreateUserPayload(values, allowCompanySelection)
    )
  );
export const updateUser = async (id, values) =>
  checkedResponse(
    await axiosInstance.put(userPath(id), buildUpdateUserPayload(values))
  );
