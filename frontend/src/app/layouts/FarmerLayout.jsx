import clsx from 'clsx';
import { ClipboardCheck, History, House, Phone, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useLocation } from 'react-router';
import { PageTransition } from '../../shared/motion/index.js';
import { Icon } from '../../shared/ui/Icon.jsx';
import { LanguageSwitch, ThemeToggle } from '../../shared/ui/menus.jsx';
import Brand from './Brand.jsx';
import SkipLink from './SkipLink.jsx';

const TABS = [
  { to: '/farmer', end: true, icon: House, key: 'farmer.nav.home' },
  { to: '/farmer/check-in', icon: ClipboardCheck, key: 'farmer.nav.checkIn' },
  { to: '/farmer/history', icon: History, key: 'farmer.nav.history' },
  { to: '/farmer/profile', icon: User, key: 'farmer.nav.profile' },
];

/** Farmer layout: one 480 px column, a bottom tab bar, 44 px touch targets, helpline in the footer. */
export default function FarmerLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  return (
    <div className="mx-auto min-h-screen max-w-farmer pb-24">
      <SkipLink />
      <header className="flex items-center justify-between gap-2 px-4 py-2">
        <Brand />
        <div className="flex items-center">
          <LanguageSwitch />
          <ThemeToggle />
        </div>
      </header>
      <main id="main" className="px-4 pb-4" tabIndex={-1}>
        <PageTransition key={pathname} className="flex flex-col gap-4">
          <Outlet />
        </PageTransition>
      </main>
      <footer className="px-4 pb-4 text-body-sm text-muted">
        <p>{t('helpline.farmerFooter')}</p>
        <a
          href="tel:14416"
          className="inline-flex min-h-touch items-center gap-2 font-semibold text-accent-text underline"
        >
          <Icon icon={Phone} size={16} />
          {t('helpline.call')}
        </a>
      </footer>
      <nav
        aria-label={t('farmer.nav.label')}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface"
      >
        <ul className="mx-auto flex max-w-farmer">
          {TABS.map((tab) => (
            <li key={tab.to} className="flex-1">
              <NavLink
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  clsx(
                    'flex min-h-[56px] flex-col items-center justify-center gap-1 text-caption font-medium transition-colors duration-fast',
                    isActive ? 'text-accent-text' : 'text-muted hover:text-ink',
                  )
                }
              >
                <Icon icon={tab.icon} />
                {t(tab.key)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
