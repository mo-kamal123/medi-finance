import { useTranslation } from 'react-i18next';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

const StatisticsCard = ({ stat }) => {
  const { t } = useTranslation('dashboard');
  const MetricIcon = stat.icon;
  const TrendIcon =
    stat.trend === 'up'
      ? ArrowUpRight
      : stat.trend === 'down'
        ? ArrowDownRight
        : Minus;
  return (
    <div className={`dash-stat ${stat.featured ? 'dash-stat-featured' : ''}`}>
      <dt className="dash-stat-heading">
        <span className={`dash-stat-icon ${stat.tone}`}>
          <MetricIcon size={20} strokeWidth={1.7} aria-hidden="true" />
        </span>
        <span>{stat.title}</span>
      </dt>
      <dd className="dash-stat-value">
        <bdi>{stat.value}</bdi>
        {stat.currency && <span>{stat.currency}</span>}
      </dd>
      <dd className="dash-stat-footer">
        <span
          dir="ltr"
          title={stat.changeLabel || t('changeComparison')}
          className={`dash-stat-change ${stat.trend === 'neutral' ? 'bg-gray-100 text-gray-600' : stat.positive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}
        >
          <TrendIcon size={13} aria-hidden="true" />
          {stat.change}
        </span>
        <span>{stat.changeLabel || t('sincePrevious')}</span>
      </dd>
      {stat.previousValue !== undefined && (
        <dd className="dash-stat-previous">
          {t('previousValue')} <bdi>{stat.previousValue}</bdi> {stat.currency}
        </dd>
      )}
    </div>
  );
};

export default StatisticsCard;
