import i18n, { createInstance } from 'i18next';
import arabic from '../../app/i18n/locales/ar/masterData.json' with { type: 'json' };
import english from '../../app/i18n/locales/en/masterData.json' with { type: 'json' };

// Lookup helpers also run without the browser entry point.
const fallback = createInstance();
fallback.init({
  lng: 'ar',
  fallbackLng: 'ar',
  defaultNS: 'masterData',
  resources: { ar: { masterData: arabic } },
  initAsync: false,
  interpolation: { escapeValue: false },
});

export const masterDataT = (key, options) =>
  (i18n.isInitialized ? i18n : fallback).t(key, options);

export const masterDataDir = () =>
  i18n.resolvedLanguage === 'en' ? 'ltr' : 'rtl';
export const masterDataLocale = () =>
  i18n.resolvedLanguage === 'en' ? 'en-GB' : 'ar-EG';

export const masterDataName = (record, field = 'name') => {
  if (!record) return '';
  const preferred = i18n.resolvedLanguage === 'en' ? 'En' : 'Ar';
  const other = preferred === 'En' ? 'Ar' : 'En';
  return (
    record[`${field}${preferred}`] ||
    record[`${field}${other}`] ||
    record[field] ||
    ''
  );
};

const normalize = (value) =>
  String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/\s+/g, ' ');
const displayKeys = new Map(
  [arabic, english].flatMap((resource) =>
    Object.entries(resource.labels).map(([key, value]) => [
      normalize(value),
      key,
    ])
  )
);
const statusKeys = {
  activated: 'active',
  active: 'active',
  deactived: 'inactive',
  deactivated: 'inactive',
  inactive: 'inactive',
  hold: 'onHold',
  pending: 'pending',
  unknown: 'unknown',
  paid: 'paid',
  partiallypaid: 'partiallyPaid',
  senttofinance: 'sentToFinance',
  senttoclaims: 'sentToClaims',
  received: 'received',
  closed: 'closed',
  open: 'open',
};

// Display labels only; IDs, filter values, and status mutations remain unchanged.
export const masterDataLabel = (value) => {
  const normalized = normalize(value);
  const key = Object.hasOwn(statusKeys, normalized)
    ? statusKeys[normalized]
    : displayKeys.get(normalized);
  return key ? masterDataT(`masterData:labels.${key}`) : value;
};
