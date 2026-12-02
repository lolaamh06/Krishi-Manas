import * as RadixCheckbox from '@radix-ui/react-checkbox';
import * as RadixRadio from '@radix-ui/react-radio-group';
import * as RadixSelect from '@radix-ui/react-select';
import * as RadixSwitch from '@radix-ui/react-switch';
import clsx from 'clsx';
import { Check, ChevronDown } from 'lucide-react';
import { forwardRef, useId } from 'react';
import { Icon } from './Icon.jsx';

const control =
  'min-h-touch w-full rounded-ctl border border-line-strong bg-surface px-3 text-body text-ink placeholder:text-muted ' +
  'transition duration-fast ease-out disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-crit';

/** Label, hint and error wired to one control. */
export function Field({ label, hint, error, id, children }) {
  const auto = useId();
  const fieldId = id ?? auto;
  const describedBy =
    [hint && `${fieldId}-hint`, error && `${fieldId}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={fieldId} className="text-body-sm font-medium text-ink">
        {label}
      </label>
      {children({
        id: fieldId,
        'aria-describedby': describedBy,
        'aria-invalid': error ? true : undefined,
      })}
      {hint ? (
        <p id={`${fieldId}-hint`} className="text-caption text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${fieldId}-error`} role="alert" className="text-caption font-medium text-crit-text">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export const TextField = forwardRef(function TextField(
  { label, hint, error, id, className, ...props },
  ref,
) {
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      {(aria) => (
        <input ref={ref} className={clsx(control, 'h-11', className)} {...aria} {...props} />
      )}
    </Field>
  );
});

export const TextArea = forwardRef(function TextArea(
  { label, hint, error, id, className, rows = 3, ...props },
  ref,
) {
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      {(aria) => (
        <textarea
          ref={ref}
          rows={rows}
          className={clsx(control, 'py-2', className)}
          {...aria}
          {...props}
        />
      )}
    </Field>
  );
});

/** Radix Select with our styling. `options` is [{ value, label }]. */
export function Select({
  label,
  hint,
  error,
  id,
  options,
  value,
  onValueChange,
  placeholder,
  disabled,
}) {
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      {(aria) => (
        <RadixSelect.Root value={value} onValueChange={onValueChange} disabled={disabled}>
          <RadixSelect.Trigger
            {...aria}
            className={clsx(
              control,
              'inline-flex items-center justify-between gap-2 text-start data-[placeholder]:text-muted',
            )}
          >
            <RadixSelect.Value placeholder={placeholder} />
            <RadixSelect.Icon>
              <Icon icon={ChevronDown} size={16} />
            </RadixSelect.Icon>
          </RadixSelect.Trigger>
          <RadixSelect.Portal>
            <RadixSelect.Content
              position="popper"
              sideOffset={4}
              className="z-50 min-w-[var(--radix-select-trigger-width)] animate-pop-in overflow-hidden rounded-ctl border border-line bg-surface shadow-pop"
            >
              <RadixSelect.Viewport className="p-1">
                {options.map((option) => (
                  <RadixSelect.Item
                    key={option.value}
                    value={option.value}
                    className="flex min-h-touch cursor-pointer items-center justify-between gap-2 rounded-ctl px-3 text-body text-ink outline-none data-[highlighted]:bg-accent/10"
                  >
                    <RadixSelect.ItemText>{option.label}</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator>
                      <Icon icon={Check} size={16} />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                ))}
              </RadixSelect.Viewport>
            </RadixSelect.Content>
          </RadixSelect.Portal>
        </RadixSelect.Root>
      )}
    </Field>
  );
}

export function Checkbox({ label, checked, onCheckedChange, disabled, id }) {
  const auto = useId();
  const boxId = id ?? auto;
  return (
    <div className="flex min-h-touch items-center gap-3">
      <RadixCheckbox.Root
        id={boxId}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] border border-line-strong bg-surface data-[state=checked]:border-accent data-[state=checked]:bg-accent disabled:opacity-50"
      >
        <RadixCheckbox.Indicator className="text-on-accent">
          <Icon icon={Check} size={16} />
        </RadixCheckbox.Indicator>
      </RadixCheckbox.Root>
      <label htmlFor={boxId} className="text-body text-ink">
        {label}
      </label>
    </div>
  );
}

/** `options` is [{ value, label }]. */
export function RadioGroup({ label, options, value, onValueChange, disabled }) {
  return (
    <RadixRadio.Root
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      aria-label={label}
      className="flex flex-col gap-1"
    >
      {options.map((option) => (
        <div key={option.value} className="flex min-h-touch items-center gap-3">
          <RadixRadio.Item
            id={`radio-${label}-${option.value}`}
            value={option.value}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-pill border border-line-strong bg-surface data-[state=checked]:border-accent"
          >
            <RadixRadio.Indicator className="h-3 w-3 rounded-pill bg-accent" />
          </RadixRadio.Item>
          <label htmlFor={`radio-${label}-${option.value}`} className="text-body text-ink">
            {option.label}
          </label>
        </div>
      ))}
    </RadixRadio.Root>
  );
}

export function Switch({ label, checked, onCheckedChange, disabled, id }) {
  const auto = useId();
  const switchId = id ?? auto;
  return (
    <div className="flex min-h-touch items-center justify-between gap-3">
      <label htmlFor={switchId} className="text-body text-ink">
        {label}
      </label>
      <RadixSwitch.Root
        id={switchId}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className="relative h-7 w-12 shrink-0 rounded-pill border border-line-strong bg-ink/10 transition duration-fast data-[state=checked]:border-accent data-[state=checked]:bg-accent disabled:opacity-50"
      >
        <RadixSwitch.Thumb className="block h-5 w-5 translate-x-1 rounded-pill bg-ink transition-transform duration-fast ease-out data-[state=checked]:translate-x-6 data-[state=checked]:bg-on-accent rtl:-translate-x-1" />
      </RadixSwitch.Root>
    </div>
  );
}
