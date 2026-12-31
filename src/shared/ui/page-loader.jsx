import { useTranslation } from 'react-i18next';
import Spinner from './spinner';
import { cn } from '../lib/cn';

const PageLoader = ({ label, className = '' }) => {
  const { t } = useTranslation('common');
  return (
    <div
      className={cn(
        'flex min-h-60 w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-gray-200 bg-white/80 p-8 text-center text-gray-600',
        className
      )}
    >
      <Spinner size="lg" />
      <p className="text-sm font-medium">{label ?? t('status.loading')}</p>
    </div>
  );
};

export default PageLoader;
