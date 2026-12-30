import { useTranslation } from 'react-i18next';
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
import { links, navigationLabel } from '../../../shared/utils/sidebar-data';
import { getErrorMessage } from '../../../shared/lib/toast';
import PageLoader from '../../../shared/ui/page-loader';

const actionIcons = {
  '/accounts-tree': FolderTree,
  '/entries': FileText,
  '/trial-balance': BarChart3,
  '/customers-invoices': Calculator,
};

const getModuleShortcuts = (items, t) =>
  items.flatMap((item) => {
    const { link, icon, sub } = item;
    return sub
      ? getModuleShortcuts(sub, t)
      : link === '/'
        ? []
        : [{ title: navigationLabel(item, t), link, icon }];
  });

const Home = () => {
  const { t, i18n } = useTranslation('dashboard');
  const { t: navT } = useTranslation('navigation');
  const permissions = useOutletContext();
  const canViewDashboard = permissions?.Dashboard?.View === true;
  const dashboard = useQuery({
    queryKey: ['dashboard', 'home'],
    queryFn: ({ signal }) => getHomeDashboard(signal),
    enabled: canViewDashboard,
  });

  if (!canViewDashboard) {
    const modules = getModuleShortcuts(
      filterNavigation(links, permissions),
      navT
    );
    return (
      <div className="dash-home" dir={i18n.dir()}>
        <WelcomeSection isDashboard={false} />
        {modules.length > 0 ? (
          <QuickActionsSection
            title={t('availableModules')}
            quickActions={modules}
            fourColumns
          />
        ) : (
          permissions && (
            <p className="rounded-xl border border-gray-200 bg-white p-6 text-gray-600">
              {t('noModules')}
            </p>
          )
        )}
      </div>
    );
  }

  if (dashboard.isPending) {
    return (
      <div role="status" aria-busy="true">
        <PageLoader label={t('loading')} />
      </div>
    );
  }

  if (dashboard.isError) {
    return (
      <div role="alert" className="rounded-xl bg-red-50 p-6 text-red-700">
        {getErrorMessage(dashboard.error, t('loadError'))}
        <button
          type="button"
          onClick={() => void dashboard.refetch()}
          className="mx-3 underline"
        >
          {t('common:actions.retry')}
        </button>
      </div>
    );
  }

  const data = dashboard.data;
  const stats = [
    {
      title: t('totalRevenue'),
      metric: data.totalRevenue,
      icon: ArrowDownLeft,
      tone: 'bg-teal-50 text-teal-700',
    },
    {
      title: t('totalExpenses'),
      metric: data.totalExpenses,
      lowerIsBetter: true,
      icon: ArrowUpRight,
      tone: 'bg-red-50 text-red-700',
    },
    {
      title: t('netProfit'),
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
      currency: t('currency'),
      change: formatChange(change),
      trend: change > 0 ? 'up' : change < 0 ? 'down' : 'neutral',
      positive: lowerIsBetter ? change < 0 : change > 0,
    };
  });
  stats.push({
    title: t('accountCount'),
    value: formatNumber(data.accounts?.total),
    change: formatChange(data.accounts?.createdInPeriod, false),
    changeLabel: t('accountsCreated'),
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
    .map(({ name, description, descriptionEn, descriptionAr, url }) => ({
      title: navigationLabel({ name, link: url }, navT),
      description:
        i18n.resolvedLanguage === 'en'
          ? descriptionEn ||
            t(`actionDescriptions.${url.slice(1)}`, {
              defaultValue: description || '',
            })
          : descriptionAr || description,
      link: url,
      icon: actionIcons[url] ?? LayoutGrid,
    }));
  const canViewActivities = data.canViewActivities === true;

  return (
    <div className="dash-home" dir={i18n.dir()}>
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
