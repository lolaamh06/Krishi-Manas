import clsx from 'clsx';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Card } from './Card.jsx';
import { Icon } from './Icon.jsx';

const DELTA = {
  up: { icon: ArrowUpRight, className: 'text-crit-text' },
  down: { icon: ArrowDownRight, className: 'text-ok-text' },
  flat: { icon: Minus, className: 'text-muted' },
};

/**
 * A single number with a label. `delta` is { direction: 'up'|'down'|'flat', text } and always shows an icon plus text.
 * Put a Sparkline in `spark`.
 */
export function StatTile({ label, value, delta, spark, className }) {
  const tone = delta ? DELTA[delta.direction] : null;
  return (
    <Card className={clsx('p-4', className)}>
      <p className="text-body-sm text-muted">{label}</p>
      <div className="mt-1 flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        <p className="font-display text-h1 text-ink">{value}</p>
        {spark ? <div className="h-8 w-24 max-w-full overflow-hidden">{spark}</div> : null}
      </div>
      {delta ? (
        <p
          className={clsx(
            'mt-1 inline-flex items-center gap-1 text-body-sm font-medium',
            tone.className,
          )}
        >
          <Icon icon={tone.icon} size={16} />
          {delta.text}
        </p>
      ) : null}
    </Card>
  );
}
