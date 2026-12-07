import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import { useNow } from '../hooks/useNow.js';

const SIZE = 44;
const STROKE = 5;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * A small countdown ring for lists. The minutes left are printed inside, and overdue prints "!", so colour is never
 * the only cue. `totalMinutes` is the length of the window the deadline belongs to.
 */
export function DeadlineRing({ deadline, totalMinutes = 15, className }) {
  const { t } = useTranslation();
  const now = useNow(15_000);
  if (!deadline) return null;
  const minutes = Math.ceil((new Date(deadline).getTime() - now) / 60_000);
  const overdue = minutes <= 0;
  const fraction = overdue ? 1 : Math.min(1, Math.max(0.03, minutes / totalMinutes));
  const tone =
    overdue || fraction < 0.25 ? 'stroke-crit' : fraction < 0.6 ? 'stroke-warn' : 'stroke-ok';
  const label = overdue ? t('ring.overdue') : t('ring.minutesLeft', { count: minutes });
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={clsx('relative inline-flex shrink-0', className)}
      style={{ width: SIZE, height: SIZE }}
    >
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-full w-full -rotate-90" aria-hidden="true">
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          className="stroke-line"
        />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
          className={tone}
        />
      </svg>
      <span
        aria-hidden="true"
        className={clsx(
          'absolute inset-0 flex items-center justify-center font-mono text-caption font-semibold',
          overdue ? 'text-crit-text' : 'text-ink',
        )}
      >
        {overdue ? '!' : minutes}
      </span>
    </span>
  );
}
