import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

// Revalidate visible field errors when changing language without resetting values.
export const useTransactionFormLanguage = (errors, trigger) => {
  const { i18n } = useTranslation('transactions');
  const previousLanguage = useRef(i18n.resolvedLanguage);
  useEffect(() => {
    if (previousLanguage.current === i18n.resolvedLanguage) return;
    previousLanguage.current = i18n.resolvedLanguage;
    const fields = Object.keys(errors).filter((field) => field !== 'root');
    if (fields.length) void trigger(fields);
  }, [i18n.resolvedLanguage, errors, trigger]);
};
