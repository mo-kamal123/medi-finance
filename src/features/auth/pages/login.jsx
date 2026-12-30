import { useState } from 'react';
import AuthForm from '../components/auth-form';
import { Trans, useTranslation } from 'react-i18next';
import { useLogin } from '../hooks/useLogin';
import { useSearchParams } from 'react-router-dom';
import { getErrorMessage } from '../../../shared/lib/toast';
import { LogIn, ShieldCheck } from 'lucide-react';

const autofillData = {
  mobileNumber: '201000000099',
  password: 'Fin!N5CTvbES6rwhhHyqs-xZ9a',
};

const Login = () => {
  const { t } = useTranslation('auth');
  const [loginData, setLoginData] = useState({
    mobileNumber: '',
    password: '',
  });
  const [searchParams] = useSearchParams();
  const { mutate: login, isPending, isError, error, reset } = useLogin();
  const handleChange = (inputKey, value) => {
    reset();
    setLoginData((prev) => ({
      ...prev,
      [inputKey]: value, // dynamic key
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isPending) return;
    login(loginData);
  };
  return (
    <div className="auth-login">
      {/* Title */}
      <div className="auth-login-heading">
        <span className="auth-login-icon">
          <LogIn size={24} strokeWidth={1.6} aria-hidden="true" />
        </span>
        <span className="auth-login-eyebrow">{t('newWorkday')}</span>
        <h1>{t('welcomeBack')}</h1>
        <p>
          <Trans
            t={t}
            i18nKey="loginDescription"
            components={{
              welcome:
                autofillData?.mobileNumber && autofillData.password ? (
                  <button
                    type="button"
                    disabled={isPending}
                    className="auth-welcome-button"
                    aria-label={t('autofill')}
                    onClick={() => {
                      reset();
                      setLoginData(autofillData);
                    }}
                  >
                    {t('welcome')}
                  </button>
                ) : (
                  <span />
                ),
            }}
          />
        </p>
      </div>

      {/* Form */}
      {isError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {typeof error?.response?.data === 'string' &&
          error.response.data.trim()
            ? error.response.data
            : getErrorMessage(error, t('loginError'))}
        </div>
      ) : searchParams.get('sessionExpired') === '1' ? (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          {t('sessionExpired')}
        </div>
      ) : null}
      <AuthForm
        onChange={handleChange}
        loginData={loginData}
        onSubmit={handleSubmit}
        isPending={isPending}
      />
      <div className="auth-login-note">
        <ShieldCheck size={17} aria-hidden="true" />
        <span>{t('accountSpace')}</span>
      </div>
      <div className="auth-help">
        <Trans t={t} i18nKey="help" components={{ contact: <span /> }} />
      </div>
    </div>
  );
};

export default Login;
