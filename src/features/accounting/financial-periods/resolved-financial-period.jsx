import { useQuery } from '@tanstack/react-query';
import { getErrorMessage } from '../../../shared/lib/toast';
import { resolveFinancialPeriod } from './financial-periods.api';
import { financialDate, financialPeriodName } from './financial-periods.utils';

const ResolvedFinancialPeriod = ({ date }) => {
  let normalized = '';
  let invalid = '';
  if (date) {
    try {
      normalized = financialDate(date);
    } catch (error) {
      invalid = error.message;
    }
  }
  const query = useQuery({
    queryKey: ['financial-periods', 'resolve', normalized],
    queryFn: ({ signal }) => resolveFinancialPeriod(normalized, signal),
    enabled: Boolean(normalized),
    retry: false,
    staleTime: 0,
  });
  return (
    <div className="space-y-1">
      <p className="text-sm font-medium text-gray-700">
        الفترة المالية{' '}
        <span className="text-xs text-gray-400">(تلقائية حسب التاريخ)</span>
      </p>
      <div
        role={invalid || query.isError ? 'alert' : 'status'}
        className={`rounded-lg border px-4 py-2 text-sm ${invalid || query.isError ? 'border-red-200 bg-red-50 text-red-700' : 'border-gray-200 bg-gray-50 text-gray-600'}`}
      >
        {invalid ||
          (query.isError
            ? getErrorMessage(query.error, 'تعذر تحديد الفترة المالية')
            : !normalized
              ? 'اختر تاريخ الحركة لتحديد الفترة'
              : query.isPending
                ? 'جاري تحديد الفترة المالية...'
                : financialPeriodName(query.data))}
        {query.isError && (
          <button
            type="button"
            className="ms-2 underline"
            onClick={() => query.refetch()}
          >
            إعادة المحاولة
          </button>
        )}
      </div>
    </div>
  );
};
export default ResolvedFinancialPeriod;
