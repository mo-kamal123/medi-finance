import { Trans, useTranslation } from 'react-i18next';
import CurrentCompany from '../../features/companies/current-company';
import { ChevronRight, Power } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { clearCredentials } from '../../features/auth/store/auth-slice';
import { toggleSidebar } from '../store/main-slice';
import { removeFromLocalStorage } from '../utils/local-storage-actions';
import ThemePicker from './theme-picker';
import LanguageSwitcher from './language-switcher';

const Navbar = () => {
  const { t, i18n } = useTranslation('navigation');
  const dispatch = useDispatch();
  const isOpen = useSelector((state) => state.main.sidebar);
  const user = useSelector((state) => state.auth.user);
  const displayName = user?.fullName || user?.username || '';

  const handleLogout = () => {
    removeFromLocalStorage('token');
    removeFromLocalStorage('user');
    dispatch(clearCredentials());
  };

  return (
    <header className="bg-white border-b border-gray-200 ps-0 pe-4 sm:pe-6 h-16 shrink-0 flex items-center justify-between">
      {/* welcome section */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          onClick={() => dispatch(toggleSidebar())}
          aria-label={t(isOpen ? 'closeSidebar' : 'openSidebar')}
          aria-expanded={isOpen}
          className="flex h-8 w-6 shrink-0 items-center justify-center rounded-e-full bg-primary text-white transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <ChevronRight
            aria-hidden="true"
            className={`h-6 w-6 transition-transform duration-300 ${isOpen === (i18n.dir() === 'rtl') ? 'rotate-180' : 'rotate-0'}`}
          />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-base sm:text-xl font-semibold text-gray-800">
            <Trans
              t={t}
              i18nKey="welcome"
              values={{ name: displayName }}
              components={{
                user: (
                  <span className="sub-font font-bold inline text-primary" />
                ),
                brand: (
                  <span className="sub-font font-bold inline text-primary" />
                ),
              }}
            />
          </h1>
          <CurrentCompany />
        </div>
      </div>

      {/* actions */}
      <div className="flex shrink-0 items-center gap-2">
        {/* <LanguageSwitcher /> */}
        <ThemePicker />

        <button
          className="p-2 rounded-lg hover:bg-red-50 transition"
          aria-label={t('logout')}
          onClick={handleLogout}
        >
          <Power className="w-5 h-5 text-red-500" />
        </button>
      </div>
    </header>
  );
};

export default Navbar;
