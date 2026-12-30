import { useTranslation } from 'react-i18next';

export default function LoginLoadingLabel() {
  const { t } = useTranslation('auth');
  return t('loadingPage');
}
