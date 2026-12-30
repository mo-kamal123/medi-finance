import { useTranslation } from 'react-i18next';
import CompanySwitcher from './company-switcher';
import { useAuthProfile } from '../auth/auth-profile-context';
import { isSuperAdmin } from '../auth/authorization';
import { useQuery } from '@tanstack/react-query';
import { Building2, RefreshCw } from 'lucide-react';
import { getCurrentCompany } from './companies.api';
import { companyLabel } from './companies.utils';
import { getErrorMessage } from '../../shared/lib/toast';

const CurrentCompany = () => {
  const { t, i18n } = useTranslation('navigation');
  const displayCompany = (company) =>
    companyLabel(company, i18n.resolvedLanguage, t('currentCompany'));
  const admin = isSuperAdmin(useAuthProfile());
  const company = useQuery({
    queryKey: ['companies', 'current'],
    queryFn: ({ signal }) => getCurrentCompany(signal),
    staleTime: 60_000,
    retry: false,
  });
  return (
    <div
      className="flex min-w-0 items-center gap-1.5 text-xs sm:text-sm"
      aria-label={t('currentCompany')}
    >
      <Building2
        size={15}
        className="shrink-0 text-primary"
        aria-hidden="true"
      />
      {company.isPending ? (
        <span role="status" className="text-gray-400">
          {t('loadingCompany')}
        </span>
      ) : company.isError ? (
        <>
          <span role="alert" className="truncate text-red-700">
            {getErrorMessage(company.error, t('companyError'))}
          </span>
          <button
            type="button"
            aria-label={t('reloadCompany')}
            onClick={() => company.refetch()}
            className="shrink-0 rounded p-1 hover:bg-gray-100"
          >
            <RefreshCw size={13} />
          </button>
        </>
      ) : (
        <span
          dir="auto"
          title={displayCompany(company.data)}
          className="truncate font-semibold text-primary"
        >
          {displayCompany(company.data)}
        </span>
      )}
      {admin && (
        <CompanySwitcher
          currentCompany={company.data}
          disabled={company.isPending || company.isError}
        />
      )}
    </div>
  );
};
export default CurrentCompany;
