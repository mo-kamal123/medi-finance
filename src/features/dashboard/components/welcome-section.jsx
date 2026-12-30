import { useTranslation } from 'react-i18next';
import { Building2, CalendarDays, LayoutDashboard } from 'lucide-react';
import { formatDate } from '../dashboard-format';

const WelcomeSection = ({ isDashboard = true, dashboard }) => {
  const { t, i18n } = useTranslation('dashboard');
  const name = dashboard?.fullName || dashboard?.userName;
  const company =
    i18n.resolvedLanguage === 'en'
      ? dashboard?.companyNameEn || dashboard?.companyName
      : dashboard?.companyName || dashboard?.companyNameEn;
  const period = dashboard?.period;
  const greeting =
    (i18n.resolvedLanguage === 'en'
      ? dashboard?.greetingEn
      : dashboard?.greetingAr || dashboard?.greeting) || t('hello');
  return (
    <header className="dash-welcome">
      <div className="dash-welcome-top">
        <div className="dash-welcome-main">
          <div className="dash-eyebrow">
            {t('home')} <span>/</span>{' '}
            {isDashboard ? t('dashboard') : t('workspace')}
          </div>
          <div className="dash-header-title">
            <span className="dash-header-icon">
              <LayoutDashboard size={20} aria-hidden="true" />
            </span>
            <h1>{isDashboard ? t('financialDashboard') : t('workspace')}</h1>
          </div>
        </div>
        <p className="dash-greeting">
          {dashboard
            ? name
              ? t('greeting', {
                  greeting,
                  name,
                })
              : greeting
            : t('welcome')}
        </p>
      </div>
      <div className="dash-header-details">
        <div className="dash-company">
          <Building2 size={16} aria-hidden="true" />
          <span>{t('company')}</span>
          <strong>{company || 'Medi Finance'}</strong>
        </div>
        {period && (
          <>
            <div className="dash-period">
              <span className="dash-period-label">
                <CalendarDays size={16} aria-hidden="true" />
                {t('financialPeriod')}
              </span>
              <span className="dash-period-value">
                <time dateTime={period.fromDate}>
                  {formatDate(period.fromDate, false, i18n.resolvedLanguage)}
                </time>
                <span>—</span>
                <time dateTime={period.toDate}>
                  {formatDate(period.toDate, false, i18n.resolvedLanguage)}
                </time>
              </span>
            </div>
            <div className="dash-period-comparison">
              <span>{t('comparePeriod')}</span>
              <span>
                {formatDate(
                  period.previousFromDate,
                  false,
                  i18n.resolvedLanguage
                )}{' '}
                —{' '}
                {formatDate(
                  period.previousToDate,
                  false,
                  i18n.resolvedLanguage
                )}
              </span>
            </div>
          </>
        )}
      </div>
      {!isDashboard && <p>{t('chooseModule')}</p>}
    </header>
  );
};

export default WelcomeSection;
