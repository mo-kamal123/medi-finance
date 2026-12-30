import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import { ArrowLeft, LayoutGrid } from 'lucide-react';

const QuickActionsSection = ({ quickActions, title, fourColumns = false }) => {
  const { t } = useTranslation('dashboard');
  return (
    <section className="dash-panel dash-actions">
      <header className="dash-section-heading">
        <div>
          <h2>
            <LayoutGrid size={19} aria-hidden="true" />
            {title ?? t('quickActions')}
          </h2>
          <p>{t('quickActionsHint')}</p>
        </div>
        <span className="dash-count">
          {t('sectionCount', { count: quickActions.length })}
        </span>
      </header>
      <div
        className={`dash-actions-grid ${fourColumns ? 'dash-actions-four' : ''}`}
      >
        {quickActions.map((action, index) => {
          const Icon = action.icon;
          return (
            <NavLink
              key={action.link}
              to={action.link}
              className="dash-action"
              data-tone={index % 4}
            >
              <span className="dash-action-icon">
                <Icon size={22} strokeWidth={1.6} aria-hidden="true" />
              </span>
              <div className="dash-action-text">
                <h3>{action.title}</h3>
                {action.description && <p>{action.description}</p>}
              </div>
              <ArrowLeft
                size={18}
                className="dash-action-arrow ltr:rotate-180"
                aria-hidden="true"
              />
            </NavLink>
          );
        })}
      </div>
    </section>
  );
};

export default QuickActionsSection;
