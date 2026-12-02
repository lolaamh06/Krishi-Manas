import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchHealth } from '../../shared/api/health.js';
import { Reveal } from '../../shared/motion/index.js';
import { LanguageSwitch, ThemeToggle } from '../../shared/ui/index.js';

/** Landing placeholder. The real page is built in Phase 2. */
export default function LandingPortal() {
  const { t } = useTranslation();
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    let active = true;
    fetchHealth().then((healthy) => {
      if (active) setStatus(healthy ? 'ok' : 'unreachable');
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto flex min-h-screen max-w-landing flex-col px-4">
      <header className="flex justify-end py-2">
        <LanguageSwitch />
        <ThemeToggle />
      </header>
      <main
        id="main"
        className="flex flex-1 flex-col items-center justify-center gap-3 text-center"
      >
        <Reveal className="flex flex-col items-center gap-3">
          <h1 className="font-display text-display-lg text-accent-text">{t('brand.name')}</h1>
          <p className="max-w-xl text-body-lg text-muted">{t('landing.placeholder')}</p>
          <p
            role="status"
            className="mt-4 rounded-ctl border border-line bg-surface px-4 py-2 text-body-sm text-ink"
          >
            {t(`landing.api.${status}`)}
          </p>
        </Reveal>
      </main>
    </div>
  );
}
