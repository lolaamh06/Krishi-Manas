import clsx from 'clsx';

const TONES = {
  neutral: 'bg-ink/10 text-ink',
  ok: 'bg-ok/15 text-ok-text',
  warn: 'bg-warn/15 text-warn-text',
  crit: 'bg-crit/15 text-crit-text',
  info: 'bg-info/15 text-info-text',
  sample: 'border border-dashed border-line-strong bg-transparent text-muted',
};

/** Small label. The `sample` tone marks placeholder content. */
export function Badge({ tone = 'neutral', className, children }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-caption font-medium',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
