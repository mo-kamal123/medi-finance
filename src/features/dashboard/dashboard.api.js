import { axiosInstance } from '../../app/api/axiosInstance';
import i18n from '../../app/i18n/index.js';

export const getHomeDashboard = async (signal) => {
  const { data } = await axiosInstance.get('/dashboard/home', { signal });
  const dashboard = data?.data ?? data;
  if (!dashboard || typeof dashboard !== 'object' || Array.isArray(dashboard)) {
    throw new Error(i18n.t('dashboard:invalidData'));
  }
  return dashboard;
};
