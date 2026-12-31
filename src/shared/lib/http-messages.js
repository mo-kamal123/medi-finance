import i18n from 'i18next';
import common from '../../app/i18n/locales/ar/common.json' with { type: 'json' };

const errorMessage = (key) =>
  i18n.isInitialized ? i18n.t(`common:errors.${key}`) : common.errors[key];

export const getForbiddenMessage = () => errorMessage('forbidden');
export const getUnexpectedErrorMessage = () => errorMessage('unexpected');
