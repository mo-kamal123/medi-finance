import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { BarChart3, Table2 } from 'lucide-react';
import { formatNumber } from '../dashboard-format';

const FinancialComparison = ({ dashboard }) => {
  const { t, i18n } = useTranslation('dashboard');
  const [view, setView] = useState('chart');
  const rows = [
    { name: t('revenue'), metric: dashboard.totalRevenue },
    { name: t('expenses'), metric: dashboard.totalExpenses },
    { name: t('netProfit'), metric: dashboard.netProfit },
  ];
  const values = rows
    .flatMap(({ metric }) => [metric?.value, metric?.previousValue])
    .filter(Number.isFinite);
  const low = Math.min(0, ...values);
  const high = Math.max(1, ...values);
  const rawStep = (high - low) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step = Math.ceil(rawStep / magnitude) * magnitude;
  const min = Math.floor(low / step) * step;
  const max = Math.ceil(high / step) * step;
  const y = (value) => 220 - ((value - min) / (max - min)) * 194;
  const ticks = Array.from(
    { length: Math.round((max - min) / step) + 1 },
    (_, index) => min + index * step
  );
  return (
    <section className="dash-panel dash-financial-chart">
      <header className="dash-section-heading">
        <div>
          <h2>{t('financialPerformance')}</h2>
          <p>{t('comparisonSubtitle')}</p>
        </div>
        <div
          className="dash-view-switch"
          role="group"
          aria-label={t('viewMode')}
        >
          <button
            type="button"
            aria-label={t('chart')}
            aria-pressed={view === 'chart'}
            onClick={() => setView('chart')}
          >
            <BarChart3 size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={t('table')}
            aria-pressed={view === 'table'}
            onClick={() => setView('table')}
          >
            <Table2 size={18} aria-hidden="true" />
          </button>
        </div>
      </header>
      {values.length === 0 ? (
        <p className="dash-empty">{t('noFinancialData')}</p>
      ) : view === 'chart' ? (
        <>
          <div className="dash-chart-legend">
            <span>
              <i className="dash-legend-current" />
              {t('currentPeriod')}
            </span>
            <span>
              <i className="dash-legend-previous" />
              {t('previousPeriod')}
            </span>
          </div>
          <div
            className="dash-chart-scroll"
            tabIndex={0}
            aria-label={t('comparisonChart')}
          >
            <svg
              viewBox="0 0 560 270"
              className="dash-chart-svg"
              role="img"
              aria-label={t('chartDescription')}
            >
              {ticks.map((tick) => (
                <g key={tick}>
                  <line
                    x1="68"
                    x2="546"
                    y1={y(tick)}
                    y2={y(tick)}
                    className={
                      tick === 0 ? 'dash-chart-baseline' : 'dash-chart-gridline'
                    }
                  />
                  <text
                    x="60"
                    y={y(tick) + 4}
                    textAnchor="end"
                    direction="ltr"
                    className="dash-chart-axis"
                  >
                    {formatNumber(tick)}
                  </text>
                </g>
              ))}
              {rows.map(({ name, metric }, index) => {
                const center =
                  i18n.dir() === 'rtl' ? 478 - index * 166 : 146 + index * 166;
                return (
                  <g key={name}>
                    {[
                      {
                        key: 'value',
                        x: center - 37,
                        label: t('currentPeriod'),
                      },
                      {
                        key: 'previousValue',
                        x: center + 5,
                        label: t('previousPeriod'),
                      },
                    ].map(({ key, x, label }) =>
                      Number.isFinite(metric?.[key]) ? (
                        <rect
                          key={key}
                          x={x}
                          y={Math.min(y(metric[key]), y(0))}
                          width="32"
                          height={Math.abs(y(metric[key]) - y(0))}
                          rx="4"
                          className={
                            key === 'value'
                              ? 'dash-chart-current'
                              : 'dash-chart-previous'
                          }
                        >
                          <title>
                            {t('chartValue', {
                              name,
                              period: label,
                              value: formatNumber(metric[key]),
                            })}
                          </title>
                        </rect>
                      ) : null
                    )}
                    <text
                      x={center}
                      y="254"
                      textAnchor="middle"
                      className="dash-chart-category"
                    >
                      {name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </>
      ) : (
        <div className="dash-comparison-table-wrap">
          <table className="dash-comparison-table">
            <thead>
              <tr>
                <th scope="col">{t('item')}</th>
                <th scope="col">{t('currentPeriod')}</th>
                <th scope="col">{t('previousPeriod')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ name, metric }) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>
                    <bdi>{formatNumber(metric?.value)}</bdi>
                  </td>
                  <td>
                    <bdi>{formatNumber(metric?.previousValue)}</bdi>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

export default FinancialComparison;
