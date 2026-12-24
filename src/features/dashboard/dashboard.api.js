import { axiosInstance } from '../../app/api/axiosInstance';

export const getHomeDashboard = async (signal) => {
  const { data } = await axiosInstance.get('/dashboard/home', { signal });
  const dashboard = data?.data ?? data;
  if (!dashboard || typeof dashboard !== 'object' || Array.isArray(dashboard)) {
    throw new Error('تعذر قراءة بيانات لوحة التحكم');
  }
  return dashboard;
};
