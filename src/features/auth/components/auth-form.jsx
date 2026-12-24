import { useId, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Phone,
} from 'lucide-react';

const AuthForm = ({ loginData, onChange, onSubmit, isPending }) => {
  const fieldId = useId();
  const [showPassword, setShowPassword] = useState(false);
  return (
    <form className="auth-form" onSubmit={onSubmit}>
      <div className="auth-field">
        <label htmlFor={`${fieldId}-phone`}>رقم الهاتف</label>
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
            placeholder="أدخل رقم الهاتف"
            value={loginData.mobileNumber}
            onChange={(e) => onChange('mobileNumber', e.target.value)}
          />
        </div>
      </div>
      <div className="auth-field">
        <label htmlFor={`${fieldId}-password`}>كلمة المرور</label>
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
            placeholder="أدخل كلمة المرور"
            value={loginData.password}
            className="auth-password-input"
            onChange={(e) => onChange('password', e.target.value)}
          />
          <button
            type="button"
            className="auth-password-toggle"
            disabled={isPending}
            aria-label={
              showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'
            }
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
        <span>{isPending ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول'}</span>
        {isPending ? (
          <LoaderCircle
            size={19}
            className="animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
        ) : (
          <ArrowLeft size={19} aria-hidden="true" />
        )}
      </button>
    </form>
  );
};

export default AuthForm;
