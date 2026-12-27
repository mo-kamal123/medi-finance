import {
  FileText,
  BarChart3,
  Calculator,
  FolderTree,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  LayoutGrid,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useOutletContext } from 'react-router-dom';
import WelcomeSection from '../components/welcome-section';
import StatisticsCard from '../components/statistics-card';
import QuickActionsSection from '../components/quick-actions-section';
import RecentActivitySection from '../components/recent-activity-section';
import FinancialComparison from '../components/financial-comparison';
import PeriodSummary from '../components/period-summary';
import '../dashboard.css';
import { getHomeDashboard } from '../dashboard.api';
import { formatChange, formatNumber } from '../dashboard-format';
import { canViewRoute, filterNavigation } from '../../auth/route-permissions';
import { links } from '../../../shared/utils/sidebar-data';
import { getErrorMessage } from '../../../shared/lib/toast';
import PageLoader from '../../../shared/ui/page-loader';

const actionIcons = {
  '/accounts-tree': FolderTree,
  '/entries': FileText,
  '/trial-balance': BarChart3,
  '/customers-invoices': Calculator,
};

const getModuleShortcuts = (items) =>
  items.flatMap(({ name, link, icon, sub }) =>
    sub
      ? getModuleShortcuts(sub)
      : link === '/'
        ? []
        : [{ title: name, link, icon }]
  );

const Home = () => {
  const permissions = useOutletContext();
  const canViewDashboard = permissions?.Dashboard?.View === true;
  const dashboard = useQuery({
    queryKey: ['dashboard', 'home'],
    queryFn: ({ signal }) => getHomeDashboard(signal),
    enabled: canViewDashboard,
  });

  if (!canViewDashboard) {
    const modules = getModuleShortcuts(filterNavigation(links, permissions));
    return (
      <div className="dash-home" dir="rtl">
        <WelcomeSection isDashboard={false} />
        {modules.length > 0 ? (
          <QuickActionsSection
            title="الأقسام المتاحة لك"
            quickActions={modules}
            fourColumns
          />
        ) : (
          permissions && (
            <p className="rounded-xl border border-gray-200 bg-white p-6 text-gray-600">
              لا توجد أقسام متاحة لحسابك حالياً.
            </p>
          )
        )}
      </div>
    );
  }

  if (dashboard.isPending) {
    return (
      <div role="status" aria-busy="true">
        <PageLoader label="جاري تحميل لوحة التحكم..." />
      </div>
    );
  }

  if (dashboard.isError) {
    return (
      <div role="alert" className="rounded-xl bg-red-50 p-6 text-red-700">
        {getErrorMessage(dashboard.error, 'تعذر تحميل لوحة التحكم.')}
        <button
          type="button"
          onClick={() => void dashboard.refetch()}
          className="mx-3 underline"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const data = dashboard.data;
  const stats = [
    {
      title: 'إجمالي الإيرادات',
      metric: data.totalRevenue,
      icon: ArrowDownLeft,
      tone: 'bg-teal-50 text-teal-700',
    },
    {
      title: 'إجمالي المصروفات',
      metric: data.totalExpenses,
      lowerIsBetter: true,
      icon: ArrowUpRight,
      tone: 'bg-red-50 text-red-700',
    },
    {
      title: 'صافي الربح',
      featured: true,
      metric: data.netProfit,
      icon: Wallet,
      tone: 'bg-emerald-50 text-emerald-700',
    },
  ].map(({ metric, lowerIsBetter = false, ...stat }) => {
    const change = metric?.changePercentage;
    return {
      ...stat,
      value: formatNumber(metric?.value),
      previousValue: formatNumber(metric?.previousValue),
      currency: 'ج.م',
      change: formatChange(change),
      trend: change > 0 ? 'up' : change < 0 ? 'down' : 'neutral',
      positive: lowerIsBetter ? change < 0 : change > 0,
    };
  });
  stats.push({
    title: 'عدد الحسابات',
    value: formatNumber(data.accounts?.total),
    change: formatChange(data.accounts?.createdInPeriod, false),
    changeLabel: 'حسابات أُنشئت خلال الفترة',
    trend: data.accounts?.createdInPeriod > 0 ? 'up' : 'neutral',
    positive: true,
    icon: FolderTree,
    tone: 'bg-sky-50 text-sky-700',
  });

  const quickActions = (data.quickActions ?? [])
    .filter(
      ({ url }) =>
        typeof url === 'string' &&
        /^\/(?!\/)/.test(url) &&
        canViewRoute(permissions, url)
    )
    .map(({ name, description, url }) => ({
      title: name,
      description,
      link: url,
      icon: actionIcons[url] ?? LayoutGrid,
    }));
  const canViewActivities = data.canViewActivities === true;

  return (
    <div className="dash-home" dir="rtl">
      <WelcomeSection dashboard={data} />
      <dl className="dash-stats">
        {stats.map((stat) => (
          <StatisticsCard key={stat.title} stat={stat} />
        ))}
      </dl>
      <div className="dash-analytics-grid">
        <FinancialComparison dashboard={data} />
        <PeriodSummary dashboard={data} />
      </div>
      <div
        className={`dash-details ${canViewActivities && quickActions.length > 0 ? 'dash-details-with-activity' : ''}`}
      >
        {quickActions.length > 0 && (
          <QuickActionsSection quickActions={quickActions} />
        )}
        {canViewActivities && (
          <RecentActivitySection recentActivity={data.recentActivities ?? []} />
        )}
      </div>
    </div>
  );
};

export default Home;
