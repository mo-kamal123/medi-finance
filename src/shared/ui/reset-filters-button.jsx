import { useTranslation } from 'react-i18next';
import { RotateCcw } from 'lucide-react';

const ResetFiltersButton = ({
  onReset,
  active,
  filters = {},
  inline = false,
}) => {
  const { t } = useTranslation('common');
  const visible =
    active ??
    Object.entries(filters).some(
      ([key, value]) =>
        key !== 'pageNumber' &&
        key !== 'pageSize' &&
        value != null &&
        String(value).trim() !== ''
    );

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={onReset}
      aria-label={t('filters.reset')}
      title={t('filters.reset')}
      className={`${inline ? 'shrink-0' : 'absolute top-0 end-0'} inline-flex h-11 items-center justify-center rounded-lg px-4 text-gray-600 transition-colors hover:text-red-600 focus-visible:outline-primary`}
    >
      <RotateCcw size={16} aria-hidden="true" />
    </button>
  );
};

export default ResetFiltersButton;
