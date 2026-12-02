import clsx from 'clsx';
import {
  BarChart3,
  Bell,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useLocation } from 'react-router';
import { PageTransition } from '../../shared/motion/index.js';
import { Icon } from '../../shared/ui/Icon.jsx';
import { LanguageSwitch, ThemeToggle } from '../../shared/ui/menus.jsx';
import Brand from './Brand.jsx';
import SkipLink from './SkipLink.jsx';

const LINKS = [
  { to: '/admin', end: true, icon: LayoutDashboard, key: 'admin.nav.command' },
  { to: '/admin/analytics', icon: BarChart3, key: 'admin.nav.analytics' },
];

/** Admin layout: collapsible sidebar, a top bar with search and bell stubs, and a 12-column content grid. */
export default function AdminLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className="flex min-h-screen">
      <SkipLink />
      <aside
        className={clsx(
          'sticky top-0 hidden h-screen shrink-0 flex-col gap-2 border-e border-line bg-surface p-2 transition-[width] duration-base ease-out md:flex',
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
                  className={({ isActive }) =>
                    clsx(
                      'flex min-h-touch items-center gap-3 rounded-ctl px-3 text-body font-medium transition-colors duration-fast',
                      collapsed && 'justify-center px-0',
                      isActive ? 'bg-accent/10 text-accent-text' : 'text-ink hover:bg-ink/10',
                    )
                  }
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
          <label className="relative hidden max-w-md flex-1 md:block">
            <span className="sr-only">{t('admin.search.label')}</span>
            <Icon
              icon={Search}
              size={16}
              className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              placeholder={t('admin.search.placeholder')}
              disabled
              className="min-h-touch w-full rounded-ctl border border-line-strong bg-bg ps-9 pe-3 text-body text-ink placeholder:text-muted disabled:cursor-not-allowed"
            />
          </label>
          <div className="ms-auto flex items-center">
            <button
              type="button"
              disabled
              aria-label={t('admin.bell')}
              className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-ctl text-ink disabled:opacity-50"
            >
              <Icon icon={Bell} />
            </button>
            <LanguageSwitch />
            <ThemeToggle />
          </div>
        </header>
        <nav
          aria-label={t('admin.nav.label')}
          className="border-b border-line bg-surface px-4 py-1 md:hidden"
        >
          <ul className="flex gap-1">
            {LINKS.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    clsx(
                      'flex min-h-touch items-center rounded-ctl px-3 text-body font-medium',
                      isActive ? 'bg-accent/10 text-accent-text' : 'text-ink',
                    )
                  }
                >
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
