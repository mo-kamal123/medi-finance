import { Navigate, Outlet } from 'react-router-dom';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import LanguageSwitcher from '../../shared/components/language-switcher';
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
  const { t, i18n } = useTranslation('auth');
  const [colorMode, setColorMode] = useState(getSavedColorMode);
  const loggedIn = useSelector((state) => state.auth.token);
  if (loggedIn) return <Navigate to="/" replace />;

  return (
    <div className="auth-shell" dir={i18n.dir()}>
      <header className="auth-header">
        <a href="/auth" className="auth-wordmark" aria-label={t('brandLogin')}>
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
          <span className="auth-header-caption">{t('workspace')}</span>
          <LanguageSwitcher />
          <div
            className="auth-mode-switch"
            role="group"
            aria-label={t('appearance')}
          >
            {[
              {
                mode: 'light',
                label: t('lightMode'),
                icon: <Sun size={17} aria-hidden="true" />,
              },
              {
                mode: 'dark',
                label: t('darkMode'),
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
              <span /> {t('storyEyebrow')}
            </div>
            <h2 id="auth-story-title">
              <Trans
                t={t}
                i18nKey="storyTitle"
                components={{ highlight: <span /> }}
              />
            </h2>
            <p className="auth-story-description">{t('storyDescription')}</p>
            <div className="auth-feature-list">
              <div>
                <span className="auth-feature-icon">
                  <FolderTree size={19} aria-hidden="true" />
                </span>
                <span>{t('organizedAccounts')}</span>
                <ArrowUpLeft size={15} aria-hidden="true" />
              </div>
              <div>
                <span className="auth-feature-icon">
                  <Files size={19} aria-hidden="true" />
                </span>
                <span>{t('connectedTransactions')}</span>
                <ArrowUpLeft size={15} aria-hidden="true" />
              </div>
              <div>
                <span className="auth-feature-icon">
                  <ChartNoAxesCombined size={19} aria-hidden="true" />
                </span>
                <span>{t('decisionReports')}</span>
                <ArrowUpLeft size={15} aria-hidden="true" />
              </div>
            </div>
          </div>
          <div className="auth-story-bottom">
            <span>{t('storyFooter')}</span>
            <span dir="ltr">MEDI / FINANCE</span>
          </div>
        </section>
        <section className="auth-form-panel" aria-label={t('login')}>
          <Outlet />
        </section>
      </main>

      <footer className="auth-footer">
        <span>{t('footer')}</span>
        <div dir="ltr" className="auth-powered">
          <span>{t('poweredBy')}</span>
          <img src={khusmLogo} alt="Khusm" />
        </div>
      </footer>
    </div>
  );
};

export default AuthLayout;
