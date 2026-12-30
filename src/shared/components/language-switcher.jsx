import { useTranslation } from 'react-i18next';
import { supportedLanguages } from '../../app/i18n/index.js';

export default function LanguageSwitcher() {
  const { t, i18n } = useTranslation('common');

  return (
    <select
      aria-label={t('language.label')}
      value={i18n.resolvedLanguage}
      onChange={(event) => void i18n.changeLanguage(event.target.value)}
      className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-sm text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {supportedLanguages.map(({ code, label }) => (
        <option key={code} value={code} lang={code}>
          {label}
        </option>
      ))}
    </select>
  );
}
