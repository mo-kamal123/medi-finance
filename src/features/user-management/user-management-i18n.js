import i18n, { createInstance } from 'i18next';
import arabic from '../../app/i18n/locales/ar/userManagement.json' with { type: 'json' };
import english from '../../app/i18n/locales/en/userManagement.json' with { type: 'json' };

// Payload and validation helpers can run without the browser entry point.
const fallback = createInstance();
fallback.init({
  lng: 'ar',
  fallbackLng: 'ar',
  defaultNS: 'userManagement',
  resources: { ar: { userManagement: arabic } },
  initAsync: false,
  interpolation: { escapeValue: false },
});

export const userManagementT = (key, options) =>
  (i18n.isInitialized ? i18n : fallback).t(key, options);
export const userManagementDir = () =>
  i18n.resolvedLanguage === 'en' ? 'ltr' : 'rtl';

export const userManagementName = (record, field = 'name') => {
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
    .replace(/\s+/g, ' ');
const messageKeys = new Map(
  [arabic, english].flatMap((resource) =>
    Object.entries(resource.labels).map(([key, value]) => [
      normalize(value),
      key,
    ])
  )
);

// Only known application messages are translated; server details and user data stay intact.
export const userManagementMessage = (value) => {
  const key = messageKeys.get(normalize(value));
  return key ? userManagementT(`userManagement:labels.${key}`) : value;
};

const catalogKey = (namespace, code) => {
  const normalized = normalize(code);
  for (const resource of [arabic, english]) {
    const key = Object.keys(resource[namespace]).find(
      (key) =>
        normalize(key) === normalized ||
        normalize(resource[namespace][key]) === normalized
    );
    if (key) return key;
  }
  return undefined;
};

const explicitLabel = (record) =>
  i18n.resolvedLanguage === 'en'
    ? record?.displayNameEn || record?.nameEn
    : record?.displayNameAr || record?.nameAr;

export const permissionModuleLabel = (value) => {
  const record = typeof value === 'string' ? { module: value } : value;
  const preferred =
    i18n.resolvedLanguage === 'en' ? record?.moduleEn : record?.moduleAr;
  if (preferred || explicitLabel(record))
    return preferred || explicitLabel(record);
  const key = catalogKey('modules', record?.module);
  return key
    ? userManagementT(`userManagement:modules.${key}`)
    : record?.module || '';
};

export const permissionResourceLabel = (record) => {
  if (explicitLabel(record)) return explicitLabel(record);
  const key = catalogKey('resources', record?.resource);
  return key
    ? userManagementT(`userManagement:resources.${key}`)
    : record?.displayName || record?.displayNameAr || record?.resource || '';
};

export const permissionDisplayLabel = (permission) => {
  if (explicitLabel(permission)) return explicitLabel(permission);
  const parts = String(permission?.code ?? '').split('.');
  const action = catalogKey('actions', parts.at(-1));
  const resource =
    catalogKey('resources', parts.slice(0, -1).join('.')) ||
    catalogKey('resources', parts.at(-2));
  if (action && resource)
    return userManagementT('userManagement:permissions.codeLabel', {
      resource: userManagementT(`userManagement:resources.${resource}`),
      action: userManagementT(`userManagement:actions.${action}`),
    });
  return (
    permission?.displayName ||
    permission?.displayNameAr ||
    permission?.code ||
    ''
  );
};
