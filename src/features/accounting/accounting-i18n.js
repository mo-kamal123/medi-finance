import i18n, { createInstance } from 'i18next';
import arabic from '../../app/i18n/locales/ar/accounting.json' with { type: 'json' };

// Pure payload/validation utilities also run outside the browser entry point.
const fallback = createInstance();
fallback.init({
  lng: 'ar',
  fallbackLng: 'ar',
  resources: { ar: { accounting: arabic } },
  initAsync: false,
  interpolation: { escapeValue: false },
});
export const accountingT = (key, options) =>
  (i18n.isInitialized ? i18n : fallback).t(key, options);

// Keep stored values intact and prefer the selected language only for display.
export const accountingName = (record, field = 'name') => {
  if (!record) return '';
  const preferred = i18n.resolvedLanguage === 'en' ? 'En' : 'Ar';
  const fallback = preferred === 'En' ? 'Ar' : 'En';
  return (
    record[`${field}${preferred}`] ||
    record[`${field}${fallback}`] ||
    record[field] ||
    ''
  );
};

const accountTypeKeys = {
  Assets: 'assets',
  Asset: 'assets',
  أصول: 'assets',
  Liabilities: 'liabilities',
  Liability: 'liabilities',
  خصوم: 'liabilities',
  Equity: 'equity',
  'حقوق ملكية': 'equity',
  Revenue: 'revenue',
  Income: 'revenue',
  إيرادات: 'revenue',
  Expenses: 'expenses',
  Expense: 'expenses',
  مصروفات: 'expenses',
  Costs: 'costs',
  Cost: 'costs',
  تكاليف: 'costs',
  General: 'general',
  عام: 'general',
};

export const accountingTypeLabel = (value) => {
  const key = accountTypeKeys[value];
  return key ? accountingT(`accounting:labels.${key}`) : value;
};
