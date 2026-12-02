import * as RadixRadio from '@radix-ui/react-radio-group';
import clsx from 'clsx';

/** A single-choice switcher. `options` is [{ value, label }]. */
export function SegmentedControl({ label, options, value, onValueChange, className }) {
  return (
    <RadixRadio.Root
      value={value}
      onValueChange={onValueChange}
      aria-label={label}
      orientation="horizontal"
      className={clsx(
        'inline-flex rounded-ctl border border-line-strong bg-surface p-1',
        className,
      )}
    >
      {options.map((option) => (
        <RadixRadio.Item
          key={option.value}
          value={option.value}
          className="min-h-touch min-w-touch rounded-[8px] px-3 text-body-sm font-medium text-ink transition duration-fast ease-out data-[state=checked]:bg-accent data-[state=checked]:text-on-accent"
        >
          {option.label}
        </RadixRadio.Item>
      ))}
    </RadixRadio.Root>
  );
}
