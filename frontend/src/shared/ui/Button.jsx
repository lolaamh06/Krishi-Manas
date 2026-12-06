import clsx from 'clsx';
import { Loader2 } from 'lucide-react';
import { forwardRef } from 'react';
import { Icon } from './Icon.jsx';

const VARIANTS = {
  primary: 'bg-accent text-on-accent hover:bg-accent/90',
  secondary: 'border border-line-strong bg-surface text-ink hover:bg-ink/5',
  ghost: 'text-ink hover:bg-ink/10',
  danger: 'bg-crit text-on-fill hover:bg-crit/90',
};

const SIZES = {
  sm: 'min-h-9 px-3 text-body-sm',
  md: 'min-h-touch px-4 text-body',
  lg: 'min-h-12 px-6 text-body-lg',
};

/** Class names of a button, so a link can look like one. */
export function buttonClasses({ variant = 'primary', size = 'md', className } = {}) {
  return clsx(
    'inline-flex select-none items-center justify-center gap-2 rounded-ctl font-medium',
    'transition duration-fast ease-out active:scale-[0.98] motion-reduce:active:scale-100',
    'disabled:cursor-not-allowed disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

/** Variants: primary, secondary, ghost, danger. Sizes: sm, md (44 px touch target), lg. */
export const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    icon,
    className,
    children,
    disabled,
    type = 'button',
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, size, className })}
      {...props}
    >
      {loading ? (
        <Icon icon={Loader2} className="animate-spin motion-reduce:animate-none" />
      ) : icon ? (
        <Icon icon={icon} />
      ) : null}
      {children}
    </button>
  );
});
