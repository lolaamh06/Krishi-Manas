import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

const LINKS = [
  { to: '/', key: 'dev.landing' },
  { to: '/farmer', key: 'dev.farmer' },
  { to: '/mitra', key: 'dev.mitra' },
  { to: '/admin', key: 'dev.admin' },
  { to: '/design', key: 'dev.design' },
];

/**
 * Development-only shortcut to open each portal without signing in.
 * TODO remove in Phase 3a (see docs/decisions.md). Rendered only when import.meta.env.DEV is true.
 */
export default function DevRoleSwitcher() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <nav
      aria-label={t('dev.label')}
      className="fixed bottom-24 end-2 z-50 rounded-ctl border border-dashed border-line-strong bg-surface p-1 text-caption shadow-pop md:bottom-2"
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="min-h-touch w-full rounded-ctl px-3 font-semibold text-ink hover:bg-ink/10"
      >
        {t('dev.label')}
      </button>
      {open ? (
        <ul className="flex flex-col">
          {LINKS.map((link) => (
            <li key={link.to}>
              <Link
                to={link.to}
                className="flex min-h-touch items-center rounded-ctl px-3 text-ink hover:bg-ink/10"
              >
                {t(link.key)}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </nav>
  );
}
