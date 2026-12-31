import i18n, { createInstance } from 'i18next';
import arabic from '../../../app/i18n/locales/ar/accountSettings.json' with { type: 'json' };
import english from '../../../app/i18n/locales/en/accountSettings.json' with { type: 'json' };

// Payload helpers also run without the browser entry point.
const fallback = createInstance();
fallback.init({
  lng: 'ar',
  fallbackLng: 'ar',
  resources: { ar: { accountSettings: arabic } },
  initAsync: false,
  interpolation: { escapeValue: false },
});
export const accountSettingsT = (key, options) =>
  (i18n.isInitialized ? i18n : fallback).t(key, options);
export const accountSettingsDir = () =>
  i18n.resolvedLanguage === 'en' ? 'ltr' : 'rtl';
export const accountSettingsLocale = () =>
  i18n.resolvedLanguage === 'en' ? 'en-GB' : 'ar-EG';

export const settingName = (setting) => {
  const preferred =
    i18n.resolvedLanguage === 'en' ? setting.nameEn : setting.nameAr;
  if (preferred) return preferred;
  if (Object.hasOwn(english.purposes, setting.purpose))
    return accountSettingsT(`accountSettings:purposes.${setting.purpose}`);
  return setting.nameAr || setting.nameEn || setting.purpose;
};

export const settingAccountName = (account) =>
  i18n.resolvedLanguage === 'en'
    ? account?.nameEn ||
      account?.accountNameEn ||
      account?.accountName ||
      account?.nameAr ||
      account?.accountNameAr ||
      ''
    : account?.nameAr ||
      account?.accountNameAr ||
      account?.accountName ||
      account?.nameEn ||
      account?.accountNameEn ||
      '';

const normalize = (value) =>
  String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ');
const messages = new Map(
  [arabic, english].flatMap((resource) =>
    Object.entries(resource.labels).map(([key, value]) => [
      normalize(value),
      key,
    ])
  )
);
// Preserve unknown server details while refreshing known messages after a language change.
export const accountSettingsMessage = (value) => {
  const key = messages.get(normalize(value));
  return key ? accountSettingsT(`accountSettings:labels.${key}`) : value;
};
