import clsx from 'clsx';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

/** Six masked digit boxes. Supports paste, backspace and arrow keys. `value` is a string of digits. */
export function PinInput({ label, value = '', onChange, length = 6, error, disabled }) {
  const { t } = useTranslation();
  const refs = useRef([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? '');

  const commit = (next) => onChange?.(next.slice(0, length));
  const focus = (index) => refs.current[Math.max(0, Math.min(length - 1, index))]?.focus();

  function handleChange(index, raw) {
    const entered = raw.replace(/\D/g, '');
    if (!entered) return;
    const next = value.slice(0, index) + entered[entered.length - 1] + value.slice(index + 1);
    commit(next.replace(/\s/g, ''));
    focus(index + 1);
  }

  function handleKeyDown(index, event) {
    if (event.key === 'Backspace') {
      event.preventDefault();
      commit(value.slice(0, index) + value.slice(index + 1));
      focus(digits[index] ? index : index - 1);
    } else if (event.key === 'ArrowLeft') focus(index - 1);
    else if (event.key === 'ArrowRight') focus(index + 1);
  }

  function handlePaste(event) {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    event.preventDefault();
    commit(pasted);
    focus(pasted.length);
  }

  return (
    <fieldset className="flex min-w-0 flex-col gap-1" disabled={disabled}>
      <legend className="mb-1 text-body-sm font-medium text-ink">{label}</legend>
      <div className="flex gap-2" onPaste={handlePaste}>
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(node) => {
              refs.current[index] = node;
            }}
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={2}
            value={digit}
            aria-label={t('pin.digit', { n: index + 1, total: length })}
            aria-invalid={error ? true : undefined}
            onChange={(event) => handleChange(index, event.target.value)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onFocus={(event) => event.target.select()}
            className={clsx(
              'h-12 min-w-0 flex-1 rounded-ctl border border-line-strong bg-surface text-center font-mono text-h3 text-ink',
              'aria-[invalid=true]:border-crit disabled:opacity-50',
            )}
          />
        ))}
      </div>
      {error ? (
        <p role="alert" className="text-caption font-medium text-crit-text">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
