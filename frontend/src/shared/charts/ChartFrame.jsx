import clsx from 'clsx';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../ui/Card.jsx';
import { EmptyState } from '../ui/states.jsx';
import { Skeleton } from '../ui/Skeleton.jsx';

/** Builds the visually hidden data summary from [label, value] pairs. */
export function summarize(t, pairs) {
  return t('chart.dataSummary', {
    items: pairs.map(([label, value]) => `${label} ${value}`).join(', '),
  });
}

function Legend({ items }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-body-sm text-muted">
      {items.map((item) => (
        <li key={item.label} className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className={clsx('h-3 w-3 shrink-0 rounded-[3px]', item.className)}
            style={item.style}
          />
          <span className="text-ink">{item.label}</span>
          {item.value != null ? <span className="font-mono text-caption">{item.value}</span> : null}
        </li>
      ))}
    </ul>
  );
}

/**
 * Shared wrapper for every chart: title, subtitle, loading skeleton with the chart's shape, empty state,
 * a text alternative (aria-label plus a visually hidden data summary), and an optional legend.
 * The drawn graphic is hidden from assistive technology; the summary carries the same data.
 */
export function ChartFrame({
  title,
  subtitle,
  summary,
  ariaLabel,
  loading = false,
  empty = false,
  height = 240,
  shape = 'rect',
  bare = false,
  legend,
  action,
  className,
  children,
}) {
  const { t } = useTranslation();
  const summaryId = useId();

  const body = loading ? (
    <div aria-busy="true">
      {shape === 'circle' ? (
        <Skeleton className="mx-auto rounded-pill" style={{ height, width: height }} />
      ) : (
        <Skeleton className="w-full" style={{ height }} />
      )}
      <span className="sr-only" role="status">
        {t('common.loading')}
      </span>
    </div>
  ) : empty ? (
    <EmptyState title={t('chart.emptyTitle')} body={t('chart.emptyBody')} className="py-6" />
  ) : (
    <>
      <div aria-hidden="true" className="my-auto w-full" style={{ height }}>
        {children}
      </div>
      <p id={summaryId} className="sr-only">
        {summary}
      </p>
    </>
  );

  if (bare) {
    return (
      <span
        role="img"
        aria-label={`${ariaLabel ?? title}${summary ? `. ${summary}` : ''}`}
        className={clsx('block', className)}
      >
        <span aria-hidden="true" className="block" style={{ height }}>
          {loading ? <Skeleton className="h-full w-full" /> : empty ? null : children}
        </span>
      </span>
    );
  }

  return (
    <Card
      as="figure"
      aria-label={ariaLabel ?? title}
      className={clsx('flex h-full flex-col p-4 md:p-6', className)}
    >
      <figcaption className="mb-4 flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="block font-display text-h3 text-ink">{title}</span>
          {subtitle ? <span className="block text-body-sm text-muted">{subtitle}</span> : null}
        </span>
        {action}
      </figcaption>
      {body}
      {legend && !loading && !empty ? <Legend items={legend} /> : null}
    </Card>
  );
}
