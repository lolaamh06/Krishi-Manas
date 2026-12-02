import { useTranslation } from 'react-i18next';

const SWATCHES = [
  'bg',
  'surface',
  'ink',
  'muted',
  'line',
  'line-strong',
  'ok',
  'warn',
  'crit',
  'info',
  'warn-chip',
  'ok-text',
  'warn-text',
  'crit-text',
  'info-text',
  'marigold-text',
  'blue-text',
  'teal-text',
  'on-fill',
];

const ACCENT_STYLE = {
  '--accent': 'var(--color-ok-text)',
  '--accent-text': 'var(--color-ok-text)',
  '--on-accent': 'var(--color-on-fill)',
};

const TYPE_SCALE = [
  ['display-xl', 'text-display-xl font-display'],
  ['display-lg', 'text-display-lg font-display'],
  ['h1', 'text-h1 font-display'],
  ['h2', 'text-h2 font-display'],
  ['h3', 'text-h3 font-display'],
  ['body-lg', 'text-body-lg'],
  ['body', 'text-body'],
  ['body-sm', 'text-body-sm'],
  ['caption', 'text-caption'],
  ['mono', 'text-mono font-mono'],
];

function Palette({ theme }) {
  const { t } = useTranslation();
  return (
    <div
      data-theme={theme}
      style={ACCENT_STYLE}
      className="rounded-card border border-line bg-bg p-4 text-ink"
    >
      <h3 className="mb-3 font-display text-h3">{t(`design.tokens.${theme}`)}</h3>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {SWATCHES.map((name) => (
          <li key={name} className="flex items-center gap-2 text-caption">
            <span
              aria-hidden="true"
              className="h-8 w-8 shrink-0 rounded-ctl border border-line-strong"
              style={{ background: `rgb(var(--color-${name}))` }}
            />
            <span className="font-mono">{name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TokensSection() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Palette theme="light" />
      <Palette theme="dark" />
    </div>
  );
}

export function TypeSection() {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-col gap-3">
      {TYPE_SCALE.map(([name, classes]) => (
        <li
          key={name}
          className="flex flex-col gap-1 border-b border-line pb-3 sm:flex-row sm:items-baseline sm:gap-6"
        >
          <span className="w-28 shrink-0 font-mono text-caption text-muted">{name}</span>
          <span className={classes}>{t('design.typeSample')}</span>
        </li>
      ))}
      <li className="text-body-sm text-muted">
        <span className="font-mono">1234567890</span> {t('design.tabular')}
      </li>
    </ul>
  );
}
