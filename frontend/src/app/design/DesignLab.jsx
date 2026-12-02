import { useTranslation } from 'react-i18next';
import { LanguageSwitch, ThemeToggle } from '../../shared/ui/index.js';
import ChartsSection from './ChartsSection.jsx';
import ComponentsSection from './ComponentsSection.jsx';
import MotionSection from './MotionSection.jsx';
import { TokensSection, TypeSection } from './TokensSection.jsx';

const SECTIONS = [
  ['tokens', TokensSection],
  ['type', TypeSection],
  ['components', ComponentsSection],
  ['charts', ChartsSection],
  ['motion', MotionSection],
];

/** Development-only lab at /design: tokens, type, every component and chart, and motion replays. */
export default function DesignLab() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-landing px-4 pb-24">
      <header className="flex items-center justify-between gap-3 py-4">
        <div>
          <h1 className="font-display text-h1 text-ink">{t('design.title')}</h1>
          <p className="text-body text-muted">{t('design.subtitle')}</p>
        </div>
        <div className="flex items-center">
          <LanguageSwitch />
          <ThemeToggle />
        </div>
      </header>
      <nav
        aria-label={t('design.nav')}
        className="sticky top-0 z-20 -mx-4 mb-6 overflow-x-auto border-b border-line bg-bg px-4"
      >
        <ul className="flex gap-1">
          {SECTIONS.map(([id]) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="flex min-h-touch items-center rounded-ctl px-3 text-body font-medium text-ink hover:bg-ink/10"
              >
                {t(`design.sections.${id}`)}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <main id="main" className="flex flex-col gap-12">
        {SECTIONS.map(([id, Section]) => (
          <section key={id} id={id} aria-labelledby={`${id}-title`} className="scroll-mt-16">
            <h2 id={`${id}-title`} className="mb-4 font-display text-h2 text-ink">
              {t(`design.sections.${id}`)}
            </h2>
            <Section />
          </section>
        ))}
      </main>
    </div>
  );
}
