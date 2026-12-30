const numberFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
});

export const formatNumber = (value) =>
  typeof value === 'number' && Number.isFinite(value)
    ? numberFormatter.format(value)
    : '—';

export const formatChange = (value, percentage = true) =>
  typeof value === 'number' && Number.isFinite(value)
    ? `${value > 0 ? '+' : ''}${formatNumber(value)}${percentage ? '%' : ''}`
    : '—';

export const formatDate = (value, includeTime = false, language = 'ar') => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'ar-EG', {
    dateStyle: 'medium',
    ...(includeTime ? { timeStyle: 'short' } : {}),
  }).format(date);
};
