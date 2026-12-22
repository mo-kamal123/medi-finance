import { formatCurrency as baseFormatCurrency } from './formatters.js';
import { arabicReportValue } from './report-presentation.js';

export {
  formatNumber,
  formatDate,
  formatDisplayValue,
  formatFileSize,
  toEnglishDigits,
  ENGLISH_NUMBER_LOCALE,
} from './formatters.js';
export const formatCurrency = (value, options) =>
  arabicReportValue(baseFormatCurrency(value, options), 'amount');
