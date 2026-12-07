import clsx from 'clsx';
import {
  BarChart3,
  Bell,
  CalendarClock,
  FileDown,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sprout,
  User,
  UserCog,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { LiveBadge } from '../../shared/api/LiveBadge.jsx';
import { useLiveEvents, useNotifications } from '../../shared/api/live.js';
import { PageTransition } from '../../shared/motion/index.js';
import { Icon } from '../../shared/ui/Icon.jsx';
import { LanguageSwitch, ThemeToggle } from '../../shared/ui/menus.jsx';
import Brand from './Brand.jsx';
import SkipLink from './SkipLink.jsx';

const LINKS = [
  { to: '/admin', end: true, icon: LayoutDashboard, key: 'admin.nav.command' },
  { to: '/admin/farmers', icon: Users, key: 'admin.nav.farmers' },
  { to: '/admin/mitras', icon: UserCog, key: 'admin.nav.mitras' },
  { to: '/admin/cases', icon: ListChecks, key: 'admin.nav.cases' },
  { to: '/admin/reassignments', icon: CalendarClock, key: 'admin.nav.reassignments' },
  { to: '/admin/analytics', icon: BarChart3, key: 'admin.nav.analytics' },
  { to: '/admin/schemes', icon: Sprout, key: 'admin.nav.schemes' },
  { to: '/admin/broadcasts', icon: Megaphone, key: 'admin.nav.broadcasts' },
  { to: '/admin/reports', icon: FileDown, key: 'admin.nav.reports' },
  { to: '/admin/settings', icon: Settings, key: 'admin.nav.settings' },
  { to: '/admin/profile', icon: User, key: 'admin.nav.profile' },
];

const linkClass =
  (collapsed) =>
  ({ isActive }) =>
    clsx(
      'flex min-h-touch items-center gap-3 rounded-ctl px-3 text-body font-medium transition-colors duration-fast',
      collapsed && 'justify-center px-0',
      isActive ? 'bg-accent/10 text-accent-text' : 'text-ink hover:bg-ink/10',
    );

/** Admin layout: collapsible sidebar, a command bar that jumps to farmers, live status, bell and a 12-column grid. */
export default function AdminLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const live = useLiveEvents(true);
  const notifications = useNotifications(live);
  const unread = notifications.data?.unread ?? 0;

  function submit(event) {
    event.preventDefault();
    const text = search.trim();
    if (!text) return;
    navigate(`/admin/farmers?search=${encodeURIComponent(text)}`);
    setSearch('');
  }

  return (
    <div className="flex min-h-screen">
      <SkipLink />
      <aside
        className={clsx(
          'sticky top-0 hidden h-screen shrink-0 flex-col gap-2 overflow-y-auto border-e border-line bg-surface p-2 transition-[width] duration-base ease-out md:flex',
          collapsed ? 'w-[72px]' : 'w-60',
        )}
      >
        <div className={clsx('flex items-center', collapsed ? 'justify-center' : 'px-2')}>
          {collapsed ? <span className="sr-only">{t('brand.name')}</span> : <Brand />}
        </div>
        <nav aria-label={t('admin.nav.label')} className="flex-1">
          <ul className="flex flex-col gap-1">
            {LINKS.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end={link.end}
                  title={collapsed ? t(link.key) : undefined}
                  className={linkClass(collapsed)}
                >
                  <Icon icon={link.icon} />
                  <span className={collapsed ? 'sr-only' : undefined}>{t(link.key)}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <button
          type="button"
          aria-expanded={!collapsed}
          aria-label={collapsed ? t('admin.sidebar.expand') : t('admin.sidebar.collapse')}
          onClick={() => setCollapsed((value) => !value)}
          className="inline-flex min-h-touch items-center justify-center rounded-ctl text-ink hover:bg-ink/10"
        >
          <Icon icon={collapsed ? PanelLeftOpen : PanelLeftClose} />
        </button>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-surface px-4 py-2">
          <div className="md:hidden">
            <Brand />
          </div>
          <form
            role="search"
            onSubmit={submit}
            className="relative hidden max-w-md flex-1 md:block"
          >
            <label>
              <span className="sr-only">{t('admin.search.label')}</span>
              <Icon
                icon={Search}
                size={16}
                className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('admin.search.placeholder')}
                className="min-h-touch w-full rounded-ctl border border-line-strong bg-bg ps-9 pe-3 text-body text-ink placeholder:text-muted"
              />
            </label>
          </form>
          <div className="ms-auto flex items-center">
            <LiveBadge state={live} />
            <NavLink
              to="/admin/notifications"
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
        <nav
          aria-label={t('admin.nav.label')}
          className="overflow-x-auto border-b border-line bg-surface px-4 py-1 md:hidden"
        >
          <ul className="flex gap-1">
            {LINKS.map((link) => (
              <li key={link.to} className="shrink-0">
                <NavLink to={link.to} end={link.end} className={linkClass(false)}>
                  {t(link.key)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <main id="main" className="p-4 md:p-6" tabIndex={-1}>
          <PageTransition key={pathname} className="grid grid-cols-12 gap-4 md:gap-6">
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </div>
  );
}
