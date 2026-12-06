import clsx from 'clsx';
import {
  Bell,
  CalendarCheck,
  ChartColumn,
  LayoutDashboard,
  ListChecks,
  User,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useLocation } from 'react-router';
import { LiveBadge } from '../../shared/api/LiveBadge.jsx';
import { useLiveEvents, useNotifications } from '../../shared/api/live.js';
import { PageTransition } from '../../shared/motion/index.js';
import { Icon } from '../../shared/ui/Icon.jsx';
import { LanguageSwitch, ThemeToggle } from '../../shared/ui/menus.jsx';
import Brand from './Brand.jsx';
import SkipLink from './SkipLink.jsx';

const LINKS = [
  { to: '/mitra', end: true, icon: LayoutDashboard, key: 'mitra.nav.dashboard' },
  { to: '/mitra/cases', icon: ListChecks, key: 'mitra.nav.cases' },
  { to: '/mitra/farmers', icon: Users, key: 'mitra.nav.farmers' },
  { to: '/mitra/tasks', icon: CalendarCheck, key: 'mitra.nav.tasks' },
  { to: '/mitra/analytics', icon: ChartColumn, key: 'mitra.nav.analytics' },
  { to: '/mitra/profile', icon: User, key: 'mitra.nav.profile' },
];

function Links({ vertical }) {
  const { t } = useTranslation();
  return (
    <ul className={clsx('flex gap-1', vertical && 'flex-col')}>
      {LINKS.map((link) => (
        <li key={link.to}>
          <NavLink
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              clsx(
                'flex min-h-touch items-center gap-2 rounded-ctl px-3 text-body font-medium transition-colors duration-fast',
                isActive ? 'bg-accent/10 text-accent-text' : 'text-ink hover:bg-ink/10',
              )
            }
          >
            <Icon icon={link.icon} />
            {t(link.key)}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

/** Mitra layout: 1100 px content, a top bar with live status and bell, and a side rail from the large breakpoint up. */
export default function MitraLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const live = useLiveEvents(true);
  const notifications = useNotifications(live);
  const unread = notifications.data?.unread ?? 0;
  return (
    <div className="min-h-screen">
      <SkipLink />
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-mitra items-center justify-between gap-2 px-4 py-2">
          <Brand />
          <div className="flex items-center">
            <LiveBadge state={live} />
            <NavLink
              to="/mitra/notifications"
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
        </div>
        <nav
          aria-label={t('mitra.nav.label')}
          className="mx-auto max-w-mitra overflow-x-auto px-4 pb-2 lg:hidden"
        >
          <Links />
        </nav>
      </header>
      <div className="mx-auto flex max-w-mitra gap-6 px-4 py-6">
        <nav aria-label={t('mitra.nav.label')} className="hidden w-52 shrink-0 lg:block">
          <Links vertical />
        </nav>
        <main id="main" className="min-w-0 flex-1" tabIndex={-1}>
          <PageTransition key={pathname} className="flex flex-col gap-6">
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </div>
  );
}
