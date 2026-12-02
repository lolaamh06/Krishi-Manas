import clsx from 'clsx';

const EDGES = {
  accent: 'border-l-4 border-l-accent',
  ok: 'border-l-4 border-l-ok',
  warn: 'border-l-4 border-l-warn',
  crit: 'border-l-4 border-l-crit',
};

/** One card anatomy for every portal: optional header, body, optional footer, optional coloured edge. */
export function Card({
  edge,
  interactive = false,
  className,
  children,
  as: Tag = 'section',
  ...props
}) {
  return (
    <Tag
      className={clsx(
        'rounded-card border border-line bg-surface shadow-card',
        edge && EDGES[edge],
        interactive &&
          'transition duration-fast ease-out hover:-translate-y-0.5 hover:shadow-pop motion-reduce:hover:translate-y-0',
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

function Header({ title, subtitle, action, className }) {
  return (
    <header
      className={clsx(
        'flex items-start justify-between gap-3 px-4 pt-4 md:px-6 md:pt-6',
        className,
      )}
    >
      <div className="min-w-0">
        <h3 className="font-display text-h3 text-ink">{title}</h3>
        {subtitle ? <p className="text-body-sm text-muted">{subtitle}</p> : null}
      </div>
      {action}
    </header>
  );
}

function Body({ className, children }) {
  return <div className={clsx('p-4 md:p-6', className)}>{children}</div>;
}

function Footer({ className, children }) {
  return (
    <footer className={clsx('border-t border-line px-4 py-3 md:px-6', className)}>
      {children}
    </footer>
  );
}

Card.Header = Header;
Card.Body = Body;
Card.Footer = Footer;
