import { Activity, Clock3, Inbox } from 'lucide-react';
import { formatDate } from '../dashboard-format';

const RecentActivitySection = ({ recentActivity = [] }) => (
  <section className="dash-panel dash-activity">
    <header className="dash-section-heading">
      <div>
        <h2>
          <Activity size={19} aria-hidden="true" />
          النشاط الأخير
        </h2>
      </div>
      <span className="dash-count">{recentActivity.length}</span>
    </header>
    {recentActivity.length === 0 ? (
      <div className="dash-empty">
        <Inbox size={30} strokeWidth={1.3} aria-hidden="true" />
        <p>لا توجد أنشطة خلال هذه الفترة.</p>
      </div>
    ) : (
      <ol className="dash-timeline">
        {recentActivity.map((activity) => (
          <li key={activity.id}>
            <span className="dash-avatar" aria-hidden="true">
              {Array.from(activity.actorName || 'م')[0]}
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
                {formatDate(activity.createdAt, true)}
              </time>
            </div>
          </li>
        ))}
      </ol>
    )}
  </section>
);

export default RecentActivitySection;
