import clsx from 'clsx';
import { Reveal } from '../../../shared/motion/index.js';

/** Shared section frame: 1280 max width, consistent spacing, eyebrow, heading and optional lead. */
export function Section({ id, eyebrow, title, lead, className, children }) {
  const headingId = `${id}-title`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={clsx('scroll-mt-20 py-16 md:py-24', className)}
    >
      <div className="mx-auto max-w-landing px-4 md:px-8">
        <Reveal>
          <header className="mb-8 max-w-3xl md:mb-12">
            <p className="text-body-sm font-semibold tracking-wide text-accent-text">{eyebrow}</p>
            <h2 id={headingId} className="mt-2 font-display text-h1 text-ink md:text-display-lg">
              {title}
            </h2>
            {lead ? <p className="mt-4 text-body-lg text-muted">{lead}</p> : null}
          </header>
        </Reveal>
        {children}
      </div>
    </section>
  );
}
