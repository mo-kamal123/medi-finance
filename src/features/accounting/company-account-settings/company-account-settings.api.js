import { axiosInstance } from '../../../app/api/axiosInstance';
import { accountId, selectableAccount } from './company-account-settings.utils';

const unwrap = (data) => data?.data ?? data;
const successful = (data) => {
  if (data?.success === false)
    throw Object.assign(new Error(data.message || 'تعذر تنفيذ العملية'), {
      response: { data },
    });
  return data;
};
const rows = (data) => {
  const value = unwrap(data);
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  throw new Error('تعذر قراءة قائمة الحسابات');
};

export const getCompanyAccountSettings = async (signal) => {
  const { data } = await axiosInstance.get('/company-account-settings', {
    signal,
  });
  const result = successful(unwrap(successful(data)));
  if (!Array.isArray(result?.settings))
    throw new Error('تعذر قراءة الإعدادات المحاسبية');
  return result;
};

export const saveCompanyAccountSettings = async (changes) => {
  if (!Array.isArray(changes) || !changes.length)
    throw new Error('لا توجد تعديلات للحفظ');
  const body = changes.map(({ purpose, accountId: id }) => {
    if (
      typeof purpose !== 'string' ||
      !purpose ||
      !Number.isSafeInteger(Number(id)) ||
      Number(id) <= 0
    )
      throw new Error('بيانات الإعداد أو الحساب غير صحيحة');
    return { purpose, accountId: Number(id) };
  });
  const { data } = await axiosInstance.put('/company-account-settings', body);
  const result = successful(unwrap(successful(data)));
  if (result?.success !== true) throw new Error('تعذر تأكيد حفظ الإعدادات');
  return result;
};

export const searchSettingAccounts = async (
  searchText,
  accountType,
  signal
) => {
  const { data } = await axiosInstance.get('/accounts/search', {
    params: {
      searchText,
      isActive: true,
      ...(accountType ? { accountType } : {}),
    },
    signal,
  });
  return rows(successful(data)).filter(selectableAccount);
};

export const validateSettingAccount = async (candidate, setting) => {
  const id = Number(accountId(candidate));
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error('الحساب غير صحيح');
  const { data } = await axiosInstance.get(`/accounts/${id}`);
  const account = unwrap(successful(data));
  if (Number(accountId(account)) !== id || !selectableAccount(account))
    throw new Error('الحساب يجب أن يكون نشطًا وغير مقفل في القيود');
  if (!setting.allowParent) {
    if (account.hasChildren === true || account.children?.length > 0)
      throw new Error('هذا الإعداد يتطلب حسابًا نهائيًا ليس له أبناء');
    const { data: children } = await axiosInstance.get(
      `/accounts/${id}/children`
    );
    if (rows(successful(children)).length > 0)
      throw new Error('هذا الإعداد يتطلب حسابًا نهائيًا ليس له أبناء');
  }
  return account;
};
