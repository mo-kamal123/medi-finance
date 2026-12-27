import { useState } from 'react';
import { BarChart3, Table2 } from 'lucide-react';
import { formatNumber } from '../dashboard-format';

const FinancialComparison = ({ dashboard }) => {
  const [view, setView] = useState('chart');
  const rows = [
    { name: 'الإيرادات', metric: dashboard.totalRevenue },
    { name: 'المصروفات', metric: dashboard.totalExpenses },
    { name: 'صافي الربح', metric: dashboard.netProfit },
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
          <h2>الأداء المالي</h2>
          <p>الفترة الحالية مقارنة بالفترة السابقة · ج.م</p>
        </div>
        <div
          className="dash-view-switch"
          role="group"
          aria-label="طريقة عرض الأداء المالي"
        >
          <button
            type="button"
            aria-label="رسم بياني"
            aria-pressed={view === 'chart'}
            onClick={() => setView('chart')}
          >
            <BarChart3 size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="جدول الأرقام"
            aria-pressed={view === 'table'}
            onClick={() => setView('table')}
          >
            <Table2 size={18} aria-hidden="true" />
          </button>
        </div>
      </header>
      {values.length === 0 ? (
        <p className="dash-empty">لا توجد بيانات مالية للمقارنة.</p>
      ) : view === 'chart' ? (
        <>
          <div className="dash-chart-legend">
            <span>
              <i className="dash-legend-current" />
              الفترة الحالية
            </span>
            <span>
              <i className="dash-legend-previous" />
              الفترة السابقة
            </span>
          </div>
          <div
            className="dash-chart-scroll"
            tabIndex={0}
            aria-label="رسم مقارنة الأداء المالي"
          >
            <svg
              viewBox="0 0 560 270"
              className="dash-chart-svg"
              role="img"
              aria-label="مقارنة الإيرادات والمصروفات وصافي الربح بين الفترتين"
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
                const center = 478 - index * 166;
                return (
                  <g key={name}>
                    {[
                      { key: 'value', x: center - 37, label: 'الفترة الحالية' },
                      {
                        key: 'previousValue',
                        x: center + 5,
                        label: 'الفترة السابقة',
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
                          <title>{`${name} — ${label}: ${formatNumber(metric[key])} ج.م`}</title>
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
                <th scope="col">البند</th>
                <th scope="col">الفترة الحالية</th>
                <th scope="col">الفترة السابقة</th>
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
