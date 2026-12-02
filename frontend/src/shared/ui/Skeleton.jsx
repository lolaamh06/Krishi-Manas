import clsx from 'clsx';

/** Loading placeholder with a 1.4 s shimmer. The shimmer is removed under reduced motion. */
export function Skeleton({ className, style }) {
  return (
    <div
      aria-hidden="true"
      style={style}
      className={clsx('relative overflow-hidden rounded-ctl bg-ink/10', className)}
    >
      <span className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-ink/10 to-transparent" />
    </div>
  );
}
