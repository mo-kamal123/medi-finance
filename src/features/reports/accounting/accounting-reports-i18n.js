import i18n, { createInstance } from 'i18next';
import arabic from '../../../app/i18n/locales/ar/accountingReports.json' with { type: 'json' };
import english from '../../../app/i18n/locales/en/accountingReports.json' with { type: 'json' };
import { formatCurrency } from '../../../shared/utils/formatters.js';
import { arabicReportValue } from '../../../shared/utils/report-presentation.js';

const fallback = createInstance();
fallback.init({
  lng: 'ar',
  fallbackLng: 'ar',
  resources: { ar: { accountingReports: arabic } },
  initAsync: false,
  interpolation: { escapeValue: false },
});
export const accountingReportsT = (key, options) =>
  (i18n.isInitialized ? i18n : fallback).t(key, options);
export const accountingReportsDir = () =>
  i18n.resolvedLanguage === 'en' ? 'ltr' : 'rtl';
export const accountingReportsLanguage = () =>
  i18n.resolvedLanguage === 'en' ? 'en' : 'ar';

export const accountingReportsCurrency = (value, options) => {
  const formatted = formatCurrency(value, options);
  return accountingReportsLanguage() === 'en'
    ? formatted
    : arabicReportValue(formatted, 'amount');
};

// Names and lookup values remain server-owned; only their display language changes.
export const accountingReportsName = (record, field = 'name') => {
  const preferred = accountingReportsLanguage() === 'en' ? 'En' : 'Ar';
  const other = preferred === 'En' ? 'Ar' : 'En';
  return (
    record?.[`${field}${preferred}`] ||
    record?.[field] ||
    record?.[`${field}${other}`] ||
    ''
  );
};
export const accountingReportsLookup = (option) => ({
  ...option,
  label: accountingReportsName(option, 'label'),
});

export const payablesStatusLabel = (row) => {
  const key = {
    Unpaid: 'unpaid',
    PartiallyPaid: 'partiallyPaid',
    Paid: 'paid',
  }[row.paymentStatus];
  return key
    ? accountingReportsT(`accountingReports:labels.${key}`)
    : accountingReportsName(row, 'paymentStatusName') ||
        row.paymentStatus ||
        '—';
};

export const payablesMethodLabel = (row) => {
  const value = accountingReportsName(row, 'paymentMethod');
  const normalized = String(value)
    .trim()
    .replace(/[\s_-]/g, '')
    .toLowerCase();
  const key = Object.keys(english.methods).find((key) =>
    [key, english.methods[key], arabic.methods[key]].some(
      (label) => label.replace(/[\s_-]/g, '').toLowerCase() === normalized
    )
  );
  return key
    ? accountingReportsT(`accountingReports:methods.${key}`)
    : value || '—';
};
