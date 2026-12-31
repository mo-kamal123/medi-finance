import { useTranslation as useUserManagementTranslation } from 'react-i18next';
const StatusBadge = ({ status }) => {
  const { t: managementT } = useUserManagementTranslation('userManagement');
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}
    >
      {status === 'active'
        ? managementT('labels.active')
        : managementT('labels.inactive')}
    </span>
  );
};
export default StatusBadge;
