import SearchableSelect from '../ui/searchable-select';
import { formatNumber } from '../utils/formatters';
import { useTranslation } from 'react-i18next';

const Pagination = ({
  currentPage = 1,
  pageSize = 10,
  totalCount = 0,
  onPageChange,
  onPageSizeChange,
}) => {
  const { t, i18n } = useTranslation('table');
  const totalPages = Math.ceil(totalCount / pageSize);

  if (totalPages <= 1) return null;

  const generatePages = () => {
    const pages = [];
    for (let i = 1; i <= totalPages; i += 1) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <nav
      dir={i18n.dir()}
      aria-label={t('pagination')}
      className="flex flex-col items-center justify-between gap-4 rounded-xl border border-gray-100 bg-white p-4 shadow-sm md:flex-row"
    >
      <div className="text-sm text-gray-600">
        {t('totalSummary', {
          current: formatNumber(currentPage, { useGrouping: false }),
          total: formatNumber(totalPages, { useGrouping: false }),
          count: totalCount,
        })}
      </div>

      <div className="flex items-center gap-2">
        <button
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="rounded-md border px-3 py-1 disabled:opacity-50"
        >
          {t('previous')}
        </button>

        {generatePages().map((page) => (
          <button
            key={page}
            aria-label={t('page', { page })}
            aria-current={page === currentPage ? 'page' : undefined}
            onClick={() => onPageChange(page)}
            className={`rounded-md border px-3 py-1 ${
              page === currentPage ? 'bg-primary text-white' : 'bg-white'
            }`}
          >
            {formatNumber(page, { useGrouping: false })}
          </button>
        ))}

        <button
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="rounded-md border px-3 py-1 disabled:opacity-50"
        >
          {t('next')}
        </button>
      </div>

      <div className="w-full md:w-28">
        <SearchableSelect
          aria-label={t('pageSize')}
          value={pageSize}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
          options={[5, 10, 20, 50]}
        />
      </div>
    </nav>
  );
};

export default Pagination;
