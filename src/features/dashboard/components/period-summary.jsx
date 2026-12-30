import { useTranslation } from 'react-i18next';
import { ArrowDownLeft, ArrowUpRight, Wallet } from 'lucide-react';
import { formatNumber } from '../dashboard-format';

const PeriodSummary = ({ dashboard }) => {
  const { t } = useTranslation('dashboard');
  const revenue = dashboard.totalRevenue?.value;
  const profit = dashboard.netProfit?.value;
  const margin =
    Number.isFinite(revenue) && revenue > 0 && Number.isFinite(profit)
      ? (profit / revenue) * 100
      : null;
  return (
    <section className="dash-panel dash-period-summary">
      <header className="dash-section-heading">
        <div>
          <h2>{t('periodSummary')}</h2>
          <p>{t('financialPosition')}</p>
        </div>
        <span className="dash-summary-icon">
          <Wallet size={20} aria-hidden="true" />
        </span>
      </header>
      <dl className="dash-summary-list">
        <div>
          <dt>
            <span className="dash-summary-dot dash-summary-dot-revenue" />
            {t('revenue')}
            <ArrowDownLeft size={16} aria-hidden="true" />
          </dt>
          <dd>
            <bdi>{formatNumber(revenue)}</bdi>
            <span>{t('currency')}</span>
          </dd>
        </div>
        <div>
          <dt>
            <span className="dash-summary-dot dash-summary-dot-expenses" />
            {t('expenses')}
            <ArrowUpRight size={16} aria-hidden="true" />
          </dt>
          <dd>
            <bdi>{formatNumber(dashboard.totalExpenses?.value)}</bdi>
            <span>{t('currency')}</span>
          </dd>
        </div>
        <div className="dash-summary-profit">
          <dt>
            <span className="dash-summary-dot dash-summary-dot-profit" />
            {t('netProfit')}
          </dt>
          <dd>
            <bdi>{formatNumber(profit)}</bdi>
            <span>{t('currency')}</span>
          </dd>
        </div>
      </dl>
      <div className="dash-profit-margin">
        <span>{t('profitMargin')}</span>
        <strong dir="ltr">
          {margin === null ? '—' : `${formatNumber(margin)}%`}
        </strong>
        <p>{t('profitMarginDescription')}</p>
      </div>
    </section>
  );
};

export default PeriodSummary;
