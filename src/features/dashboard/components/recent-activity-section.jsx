import { useTranslation } from 'react-i18next';
import { Activity, Clock3, Inbox } from 'lucide-react';
import { formatDate } from '../dashboard-format';

const RecentActivitySection = ({ recentActivity = [] }) => {
  const { t, i18n } = useTranslation('dashboard');
  return (
    <section className="dash-panel dash-activity">
      <header className="dash-section-heading">
        <div>
          <h2>
            <Activity size={19} aria-hidden="true" />
            {t('recentActivity')}
          </h2>
        </div>
        <span className="dash-count">{recentActivity.length}</span>
      </header>
      {recentActivity.length === 0 ? (
        <div className="dash-empty">
          <Inbox size={30} strokeWidth={1.3} aria-hidden="true" />
          <p>{t('noActivity')}</p>
        </div>
      ) : (
        <ol className="dash-timeline">
          {recentActivity.map((activity) => (
            <li key={activity.id}>
              <span className="dash-avatar" aria-hidden="true">
                {Array.from(activity.actorName || t('actorInitial'))[0]}
              </span>
              <div className="dash-activity-body">
                <span className="dash-activity-type">
                  {activity.entityName || activity.entityType}
                </span>
                <p>
                  {activity.message ||
                    [
                      activity.actorName,
                      activity.actionName,
                      activity.entityName,
                      activity.documentNumber,
                    ]
                      .filter(Boolean)
                      .join(' ')}
                </p>
                <time dateTime={activity.createdAt}>
                  <Clock3 size={12} aria-hidden="true" />
                  {formatDate(activity.createdAt, true, i18n.resolvedLanguage)}
                </time>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};

export default RecentActivitySection;
