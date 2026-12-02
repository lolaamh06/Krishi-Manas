import clsx from 'clsx';

const DOTS = {
  neutral: 'bg-line-strong',
  ok: 'bg-ok',
  warn: 'bg-warn',
  crit: 'bg-crit',
  info: 'bg-info',
};

/** Vertical event list. `items` is [{ id, title, time, body, tone }]. */
export function Timeline({ items, label }) {
  return (
    <ol aria-label={label} className="flex flex-col">
      {items.map((item, index) => (
        <li key={item.id} className="relative flex gap-3 pb-4 last:pb-0">
          {index < items.length - 1 ? (
            <span
              aria-hidden="true"
              className="absolute start-[7px] top-4 h-full w-px bg-line-strong"
            />
          ) : null}
          <span
            aria-hidden="true"
            className={clsx(
              'relative mt-1 h-4 w-4 shrink-0 rounded-pill border-2 border-surface',
              DOTS[item.tone ?? 'neutral'],
            )}
          />
          <div className="min-w-0">
            <p className="text-body font-medium text-ink">{item.title}</p>
            {item.time ? <p className="font-mono text-caption text-muted">{item.time}</p> : null}
            {item.body ? <p className="mt-1 text-body-sm text-muted">{item.body}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
