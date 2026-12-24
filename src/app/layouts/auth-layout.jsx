import { Navigate, Outlet } from 'react-router-dom';
import { useState } from 'react';
import { useSelector } from 'react-redux';
import {
  ArrowUpLeft,
  ChartNoAxesCombined,
  Files,
  FolderTree,
  Moon,
  Sun,
} from 'lucide-react';
import {
  getSavedColorMode,
  saveColorMode,
} from '../../shared/utils/color-mode';
import logo from '../assets/logo.png';
import khusmLogo from '../assets/Khusm Logo (1).png';
import './auth-layout.css';

const AuthLayout = () => {
  const [colorMode, setColorMode] = useState(getSavedColorMode);
  const loggedIn = useSelector((state) => state.auth.token);
  if (loggedIn) return <Navigate to="/" replace />;

  return (
    <div className="auth-shell" dir="rtl">
      <header className="auth-header">
        <a
          href="/auth"
          className="auth-wordmark"
          aria-label="Medi Finance — تسجيل الدخول"
        >
          <span className="auth-brand-icon">
            <ChartNoAxesCombined
              size={21}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </span>
          <span dir="ltr">
            Medi<span className="auth-wordmark-light"> Finance</span>
          </span>
        </a>
        <div className="auth-header-actions">
          <span className="auth-header-caption">مساحة عملك المالية</span>
          <div
            className="auth-mode-switch"
            role="group"
            aria-label="مظهر الواجهة"
          >
            {[
              {
                mode: 'light',
                label: 'الوضع الفاتح',
                icon: <Sun size={17} aria-hidden="true" />,
              },
              {
                mode: 'dark',
                label: 'الوضع الداكن',
                icon: <Moon size={17} aria-hidden="true" />,
              },
            ].map(({ mode, label, icon }) => (
              <button
                key={mode}
                type="button"
                aria-label={label}
                aria-pressed={colorMode === mode}
                title={label}
                onClick={() => {
                  saveColorMode(mode);
                  setColorMode(mode);
                }}
              >
                {icon}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="auth-main">
        <section className="auth-story" aria-labelledby="auth-story-title">
          <div
            className="auth-story-orbit auth-story-orbit-one"
            aria-hidden="true"
          />
          <div
            className="auth-story-orbit auth-story-orbit-two"
            aria-hidden="true"
          />
          <div className="auth-story-content">
            <img src={logo} alt="Medi Finance" className="auth-story-logo" />
            <div className="auth-eyebrow">
              <span /> إدارة مالية برؤية أوضح
            </div>
            <h2 id="auth-story-title">
              كل أرقامك. <br />
              كل قراراتك. <br />
              <span>في مكان واحد.</span>
            </h2>
            <p className="auth-story-description">
              من أول قيد إلى آخر تقرير، نظّم حساباتك وتابع أعمالك بخطوات أبسط
              ورؤية أشمل.
            </p>
            <div className="auth-feature-list">
              <div>
                <span className="auth-feature-icon">
                  <FolderTree size={19} aria-hidden="true" />
                </span>
                <span>حسابات منظّمة</span>
                <ArrowUpLeft size={15} aria-hidden="true" />
              </div>
              <div>
                <span className="auth-feature-icon">
                  <Files size={19} aria-hidden="true" />
                </span>
                <span>معاملات مترابطة</span>
                <ArrowUpLeft size={15} aria-hidden="true" />
              </div>
              <div>
                <span className="auth-feature-icon">
                  <ChartNoAxesCombined size={19} aria-hidden="true" />
                </span>
                <span>تقارير تساعدك على القرار</span>
                <ArrowUpLeft size={15} aria-hidden="true" />
              </div>
            </div>
          </div>
          <div className="auth-story-bottom">
            <span>وضوح في التفاصيل. ثقة في الخطوة التالية.</span>
            <span dir="ltr">MEDI / FINANCE</span>
          </div>
        </section>
        <section className="auth-form-panel" aria-label="تسجيل الدخول">
          <Outlet />
        </section>
      </main>

      <footer className="auth-footer">
        <span>ميدي فاينانس · نظام الإدارة المالية</span>
        <div dir="ltr" className="auth-powered">
          <span>Powered by</span>
          <img src={khusmLogo} alt="Khusm" />
        </div>
      </footer>
    </div>
  );
};

export default AuthLayout;
