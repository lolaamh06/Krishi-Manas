import clsx from 'clsx';
import {
  Bell,
  ClipboardCheck,
  FileText,
  History,
  House,
  Landmark,
  Phone,
  User,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router';
import { LiveBadge } from '../../shared/api/LiveBadge.jsx';
import { useCheckinStatus } from '../../shared/api/hooks.js';
import { useLiveEvents, useNotifications } from '../../shared/api/live.js';
import { PageTransition } from '../../shared/motion/index.js';
import { Icon } from '../../shared/ui/Icon.jsx';
import { LanguageSwitch, ThemeToggle } from '../../shared/ui/menus.jsx';
import { ChangePinForm } from '../../portals/farmer/pages/Profile.jsx';
import { useAuth } from '../../shared/api/auth.jsx';
import Brand from './Brand.jsx';
import SkipLink from './SkipLink.jsx';

const TABS = [
  { to: '/farmer', end: true, icon: House, key: 'farmer.nav.home' },
  { to: '/farmer/check-in', icon: ClipboardCheck, key: 'farmer.nav.checkIn' },
  { to: '/farmer/history', icon: History, key: 'farmer.nav.history' },
  { to: '/farmer/schemes', icon: Landmark, key: 'farmer.nav.schemes' },
  { to: '/farmer/documents', icon: FileText, key: 'farmer.nav.documents' },
  { to: '/farmer/profile', icon: User, key: 'farmer.nav.profile' },
];

/**
 * Farmer layout: one 480 px column, a bottom tab bar, 44 px touch targets, helpline in the footer.
 * Until the first check-in is done the only reachable page is the check-in. After an admin PIN reset the
 * only reachable page is the change-PIN form.
 */
export default function FarmerLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const auth = useAuth();
  const live = useLiveEvents(true);
  const notifications = useNotifications(live);
  const status = useCheckinStatus();
  const unread = notifications.data?.unread ?? 0;

  if (auth.user.mustChangeCredentials) {
    return (
      <div className="mx-auto max-w-farmer p-4">
        <h1 className="mb-4 font-display text-h1 text-ink">{t('farmer.profile.changePin')}</h1>
        <ChangePinForm forced />
      </div>
    );
  }
  if (status.data?.onboardingIncomplete && pathname !== '/farmer/check-in') {
    return <Navigate to="/farmer/check-in" replace />;
  }
  const onboarding = status.data?.onboardingIncomplete;

  return (
    <div className="mx-auto min-h-screen max-w-farmer pb-24">
      <SkipLink />
      <header className="flex items-center justify-between gap-2 px-4 py-2">
        <Brand />
        <div className="flex items-center">
          <LiveBadge state={live} />
          <NavLink
            to="/farmer/notifications"
            aria-label={t('notifications.bell', { count: unread })}
            className="relative inline-flex min-h-touch min-w-touch items-center justify-center text-ink"
          >
            <Icon icon={Bell} />
            {unread > 0 ? (
              <span
                aria-hidden="true"
                className="absolute end-1 top-1 rounded-pill bg-crit px-1 text-caption text-on-fill"
              >
                {unread}
              </span>
            ) : null}
          </NavLink>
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
      {onboarding ? null : (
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
      )}
    </div>
  );
}
