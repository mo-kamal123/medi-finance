import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

export const useUserManagementFormLanguage = (errors, trigger) => {
  const { i18n } = useTranslation('userManagement');
  const previousLanguage = useRef(i18n.resolvedLanguage);
  useEffect(() => {
    if (previousLanguage.current === i18n.resolvedLanguage) return;
    previousLanguage.current = i18n.resolvedLanguage;
    const fields = Object.keys(errors).filter((field) => field !== 'root');
    if (fields.length) void trigger(fields);
  }, [i18n.resolvedLanguage, errors, trigger]);
};
