import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const AdditionalFilters = ({ children, count = 0 }) => {
  const { t } = useTranslation('common');
  return (
    <details className="group rounded-xl border border-gray-200 bg-white">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 [&::-webkit-details-marker]:hidden">
        <SlidersHorizontal size={16} aria-hidden="true" />
        <span>{t('filters.additional')}</span>
        {count > 0 && (
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
            {count}
          </span>
        )}
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="ms-auto transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="grid gap-4 border-t border-gray-100 p-4 sm:grid-cols-2 lg:grid-cols-3">
        {children}
      </div>
    </details>
  );
};

export default AdditionalFilters;
