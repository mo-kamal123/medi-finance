import { useId, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Phone,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

const AuthForm = ({ loginData, onChange, onSubmit, isPending }) => {
  const { t } = useTranslation('auth');
  const formRef = useRef(null);
  const fieldId = useId();
  const [showPassword, setShowPassword] = useState(false);
  useEffect(() => {
    // Refresh existing validation messages when the selected language changes.
    for (const input of formRef.current?.querySelectorAll('input') ?? []) {
      if (input.validity.customError) {
        input.setCustomValidity(
          input.validity.valueMissing ? t(input.dataset.requiredMessage) : ''
        );
      }
    }
  }, [t, loginData.mobileNumber, loginData.password]);
  const validateRequired = (event) => {
    const input = event.currentTarget;
    input.setCustomValidity(
      input.validity.valueMissing ? t(input.dataset.requiredMessage) : ''
    );
  };
  return (
    <form ref={formRef} className="auth-form" onSubmit={onSubmit}>
      <div className="auth-field">
        <label htmlFor={`${fieldId}-phone`}>{t('phone')}</label>
        <div className="auth-input-wrap">
          <Phone size={18} className="auth-input-icon" aria-hidden="true" />
          <input
            id={`${fieldId}-phone`}
            name="mobileNumber"
            type="tel"
            inputMode="tel"
            required
            disabled={isPending}
            autoComplete="username"
            placeholder={t('phonePlaceholder')}
            data-required-message="phoneRequired"
            onInvalid={validateRequired}
            onInput={(event) => event.currentTarget.setCustomValidity('')}
            value={loginData.mobileNumber}
            onChange={(e) => onChange('mobileNumber', e.target.value)}
          />
        </div>
      </div>
      <div className="auth-field">
        <label htmlFor={`${fieldId}-password`}>{t('password')}</label>
        <div className="auth-input-wrap">
          <LockKeyhole
            size={18}
            className="auth-input-icon"
            aria-hidden="true"
          />
          <input
            id={`${fieldId}-password`}
            name="password"
            type={showPassword ? 'text' : 'password'}
            required
            disabled={isPending}
            autoComplete="current-password"
            placeholder={t('passwordPlaceholder')}
            data-required-message="passwordRequired"
            onInvalid={validateRequired}
            onInput={(event) => event.currentTarget.setCustomValidity('')}
            value={loginData.password}
            className="auth-password-input"
            onChange={(e) => onChange('password', e.target.value)}
          />
          <button
            type="button"
            className="auth-password-toggle"
            disabled={isPending}
            aria-label={t(showPassword ? 'hidePassword' : 'showPassword')}
            aria-pressed={showPassword}
            aria-controls={`${fieldId}-password`}
            onClick={() => setShowPassword((visible) => !visible)}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </div>
      <button
        type="submit"
        disabled={isPending}
        aria-busy={isPending}
        className="auth-submit"
      >
        <span>{t(isPending ? 'loggingIn' : 'login')}</span>
        {isPending ? (
          <LoaderCircle
            size={19}
            className="animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
        ) : (
          <ArrowLeft size={19} className="ltr:rotate-180" aria-hidden="true" />
        )}
      </button>
    </form>
  );
};

export default AuthForm;
