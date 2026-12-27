import { Building2, CalendarDays, LayoutDashboard } from 'lucide-react';
import { formatDate } from '../dashboard-format';

const WelcomeSection = ({ isDashboard = true, dashboard }) => {
  const name = dashboard?.fullName || dashboard?.userName;
  const company = dashboard?.companyName || dashboard?.companyNameEn;
  const period = dashboard?.period;
  return (
    <header className="dash-welcome">
      <div className="dash-welcome-top">
        <div className="dash-welcome-main">
          <div className="dash-eyebrow">
            الرئيسية <span>/</span>{' '}
            {isDashboard ? 'لوحة التحكم' : 'مساحة العمل'}
          </div>
          <div className="dash-header-title">
            <span className="dash-header-icon">
              <LayoutDashboard size={20} aria-hidden="true" />
            </span>
          <h1>{isDashboard ? 'لوحة الأداء المالي' : 'مساحة العمل'}</h1>
          </div>
        </div>
        <p className="dash-greeting">
          {dashboard
            ? `${dashboard.greetingAr || dashboard.greeting || 'مرحباً'}${name ? `، ${name}` : ''}`
            : 'مرحباً بك في Medi Finance'}
        </p>
      </div>
      <div className="dash-header-details">
        <div className="dash-company">
          <Building2 size={16} aria-hidden="true" />
          <span>الشركة:</span>
          <strong>{company || 'Medi Finance'}</strong>
        </div>
        {period && (
          <>
            <div className="dash-period">
              <span className="dash-period-label">
                <CalendarDays size={16} aria-hidden="true" />
                الفترة المالية:
              </span>
              <span className="dash-period-value">
                <time dateTime={period.fromDate}>
                  {formatDate(period.fromDate)}
                </time>
                <span>—</span>
                <time dateTime={period.toDate}>
                  {formatDate(period.toDate)}
                </time>
              </span>
            </div>
            <div className="dash-period-comparison">
              <span>مقارنة بالفترة:</span>
              <span>
                {formatDate(period.previousFromDate)} —{' '}
                {formatDate(period.previousToDate)}
              </span>
            </div>
          </>
        )}
      </div>
      {!isDashboard && (
        <p>اختر القسم الذي تريد فتحه من الأقسام المتاحة لحسابك.</p>
      )}
    </header>
  );
};

export default WelcomeSection;
