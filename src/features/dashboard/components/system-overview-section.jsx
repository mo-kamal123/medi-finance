import { useTranslation } from 'react-i18next';
import { BarChart3, FileText, Users } from 'lucide-react';

const SystemOverviewSection = () => {
  const { t } = useTranslation('dashboard');
  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">
        {t('systemOverview')}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="text-center p-4 rounded-lg bg-gray-50">
          <Users size={32} className="text-primary mx-auto mb-2" />
          <h3 className="font-semibold text-gray-900 mb-1">
            {t('userManagement')}
          </h3>
          <p className="text-sm text-gray-600">{t('userManagementHint')}</p>
        </div>
        <div className="text-center p-4 rounded-lg bg-gray-50">
          <FileText size={32} className="text-primary mx-auto mb-2" />
          <h3 className="font-semibold text-gray-900 mb-1">
            {t('accounting')}
          </h3>
          <p className="text-sm text-gray-600">{t('accountingHint')}</p>
        </div>
        <div className="text-center p-4 rounded-lg bg-gray-50">
          <BarChart3 size={32} className="text-primary mx-auto mb-2" />
          <h3 className="font-semibold text-gray-900 mb-1">{t('reports')}</h3>
          <p className="text-sm text-gray-600">{t('reportsHint')}</p>
        </div>
      </div>
    </div>
  );
};

export default SystemOverviewSection;
