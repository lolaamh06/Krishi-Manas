import clsx from 'clsx';

const SIZES = {
  sm: 'h-8 w-8 text-caption',
  md: 'h-10 w-10 text-body-sm',
  lg: 'h-14 w-14 text-body-lg',
};

/** Initials in a circle. `label` is the accessible name; the initials come from its words. */
export function Avatar({ label, size = 'md', className }) {
  const initials = label
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => [...word][0].toUpperCase())
    .join('');
  return (
    <span
      role="img"
      aria-label={label}
      className={clsx(
        'inline-flex shrink-0 items-center justify-center rounded-pill bg-accent/15 font-semibold text-accent-text',
        SIZES[size],
        className,
      )}
    >
      {initials}
    </span>
  );
}
