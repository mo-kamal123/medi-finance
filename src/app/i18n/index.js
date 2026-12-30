import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';

export const supportedLanguages = [
  { code: 'ar', label: 'العربية' },
  { code: 'en', label: 'English' },
];

// JSON filenames become namespaces, so modules can be migrated independently.
const files = import.meta.glob('./locales/*/*.json', {
  eager: true,
  import: 'default',
});
const resources = {};
for (const [path, translations] of Object.entries(files)) {
  const [, language, namespace] = path.match(
    /\/locales\/([^/]+)\/([^/]+)\.json$/
  );
  resources[language] ??= {};
  resources[language][namespace] = translations;
}

i18n.on('languageChanged', (language) => {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = language;
  document.documentElement.dir = i18n.dir(language);
});

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    supportedLngs: supportedLanguages.map(({ code }) => code),
    fallbackLng: 'ar',
    load: 'languageOnly',
    ns: Object.keys(resources.ar),
    defaultNS: 'common',
    fallbackNS: 'common',
    initAsync: false,
    returnNull: false,
    returnEmptyString: false,
    interpolation: { escapeValue: false },
    detection: {
      // Preserve Arabic on first visit; only an explicit choice changes it.
      order: ['localStorage'],
      lookupLocalStorage: 'medi-finance-language',
      caches: ['localStorage'],
    },
  });

export default i18n;
