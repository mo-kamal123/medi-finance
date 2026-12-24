import { formatDate } from '../dashboard-format';

const RecentActivitySection = ({ recentActivity = [] }) => {
  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">
        النشاط الأخير
      </h2>
      <div className="space-y-4">
        {recentActivity.length === 0 && (
          <p className="text-sm text-gray-500">
            لا توجد أنشطة خلال هذه الفترة.
          </p>
        )}
        {recentActivity.map((activity) => (
          <div
            key={activity.id}
            className="flex items-start gap-3 pb-4 border-b border-gray-100 last:border-0 last:pb-0"
          >
            <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm text-gray-900 font-medium">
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
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-primary font-medium">
                  {activity.entityName || activity.entityType}
                </span>
                <span className="text-xs text-gray-500">•</span>
                <time
                  dateTime={activity.createdAt}
                  className="text-xs text-gray-500"
                >
                  {formatDate(activity.createdAt, true)}
                </time>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecentActivitySection;
