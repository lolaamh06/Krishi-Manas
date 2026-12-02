import clsx from 'clsx';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Icon } from './Icon.jsx';

/** Horizontal steps. `steps` is [{ label }]; `current` is the zero-based active index. */
export function Stepper({ steps, current, label }) {
  const { t } = useTranslation();
  return (
    <ol aria-label={label} className="flex items-center gap-2">
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={step.label}
            aria-current={active ? 'step' : undefined}
            className="flex flex-1 items-center gap-2 last:flex-none"
          >
            <span
              className={clsx(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-pill border text-body-sm font-semibold',
                done && 'border-accent bg-accent text-on-accent',
                active && 'border-accent text-accent-text',
                !done && !active && 'border-line-strong text-muted',
              )}
            >
              {done ? <Icon icon={Check} size={16} /> : index + 1}
            </span>
            <span
              className={clsx('text-body-sm', active ? 'font-semibold text-ink' : 'text-muted')}
            >
              {step.label}
              <span className="sr-only">
                {done ? ` (${t('stepper.done')})` : active ? ` (${t('stepper.current')})` : ''}
              </span>
            </span>
            {index < steps.length - 1 ? (
              <span aria-hidden="true" className="h-px flex-1 bg-line-strong" />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
