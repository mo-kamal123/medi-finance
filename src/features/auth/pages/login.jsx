import { useState } from 'react';
import AuthForm from '../components/auth-form';
import { useLogin } from '../hooks/useLogin';
import { useSearchParams } from 'react-router-dom';
import { getErrorMessage } from '../../../shared/lib/toast';
import { LogIn, ShieldCheck } from 'lucide-react';

const autofillData = {
  mobileNumber: '201000000099',
  password: 'Fin!N5CTvbES6rwhhHyqs-xZ9a',
};

const Login = () => {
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
        <span className="auth-login-eyebrow">لنبدأ يوم عمل جديد</span>
        <h1>أهلاً بعودتك</h1>
        <p>
          {autofillData?.mobileNumber && autofillData.password ? (
            <button
              type="button"
              disabled={isPending}
              className="auth-welcome-button"
              aria-label="أهلاً بك، ملء بيانات تسجيل الدخول"
              onClick={() => {
                reset();
                setLoginData(autofillData);
              }}
            >
              أهلاً بك
            </button>
          ) : (
            'أهلاً بك'
          )}
          ، سجّل دخولك للمتابعة إلى حسابك.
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
            : getErrorMessage(
                error,
                'تعذر تسجيل الدخول، يرجى المحاولة مرة أخرى'
              )}
        </div>
      ) : searchParams.get('sessionExpired') === '1' ? (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى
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
        <span>مساحتك لإدارة حساباتك وأعمالك المالية</span>
      </div>
      <div className="auth-help">
        تواجه مشكلة في الدخول؟ <span>تواصل مع مسؤول النظام</span>
      </div>
    </div>
  );
};

export default Login;
