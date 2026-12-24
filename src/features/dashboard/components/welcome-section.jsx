import { BarChart3 } from 'lucide-react';
import { formatDate } from '../dashboard-format';

const WelcomeSection = ({ isDashboard = true, dashboard }) => {
  const name = dashboard?.fullName || dashboard?.userName;
  const company = dashboard?.companyName || dashboard?.companyNameEn;
  const period = dashboard?.period;
  return (
    <div className="bg-gradient-to-r from-primary to-primary/80 rounded-2xl p-6 sm:p-8 text-white shadow-lg">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold mb-2">
            {dashboard
              ? `${dashboard.greetingAr || dashboard.greeting || 'مرحباً'}${name ? `، ${name}` : ''}`
              : 'مرحباً بك في Medi Finance'}
          </h1>
          <p className="text-white/90 text-sm sm:text-base">
            {company ||
              (isDashboard
                ? 'نظام محاسبي متكامل لإدارة شؤونك المالية بكفاءة'
                : 'اختر القسم الذي تريد فتحه من الأقسام المتاحة لحسابك.')}
          </p>
          {period && (
            <div className="mt-3 space-y-1 text-sm text-white/90">
              <p>
                الفترة: {formatDate(period.fromDate)} —{' '}
                {formatDate(period.toDate)}
              </p>
              <p>
                مقارنة بالفترة: {formatDate(period.previousFromDate)} —{' '}
                {formatDate(period.previousToDate)}
              </p>
            </div>
          )}
        </div>
        {isDashboard && (
          <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2">
            <BarChart3 size={24} />
            <span className="font-semibold">لوحة التحكم</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default WelcomeSection;
