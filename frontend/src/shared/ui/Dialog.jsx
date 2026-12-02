import * as RadixDialog from '@radix-ui/react-dialog';
import clsx from 'clsx';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Icon } from './Icon.jsx';

const SIDES = {
  center:
    'left-1/2 top-1/2 w-[calc(100%-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-card animate-pop-in',
  right: 'inset-y-0 end-0 w-full max-w-md animate-slide-right',
  left: 'inset-y-0 start-0 w-full max-w-sm animate-slide-left',
  bottom: 'inset-x-0 bottom-0 max-h-[85vh] rounded-t-card animate-slide-up',
};

function Panel({ side, title, description, children, footer }) {
  const { t } = useTranslation();
  return (
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="fixed inset-0 z-40 animate-fade-in bg-ink/40" />
      <RadixDialog.Content
        className={clsx(
          'fixed z-50 flex flex-col overflow-y-auto border border-line bg-surface shadow-pop',
          SIDES[side],
        )}
        {...(description ? {} : { 'aria-describedby': undefined })}
      >
        <header className="flex items-start justify-between gap-3 p-4 md:p-6">
          <div>
            <RadixDialog.Title className="font-display text-h3 text-ink">{title}</RadixDialog.Title>
            {description ? (
              <RadixDialog.Description className="mt-1 text-body-sm text-muted">
                {description}
              </RadixDialog.Description>
            ) : null}
          </div>
          <RadixDialog.Close
            aria-label={t('common.close')}
            className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-ctl text-ink hover:bg-ink/10"
          >
            <Icon icon={X} />
          </RadixDialog.Close>
        </header>
        <div className="flex-1 px-4 pb-4 md:px-6">{children}</div>
        {footer ? (
          <footer className="flex flex-wrap justify-end gap-2 border-t border-line p-4 md:px-6">
            {footer}
          </footer>
        ) : null}
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}

/** Modal dialog. Radix handles focus trap, Escape and labelling. */
export function Dialog({ open, onOpenChange, trigger, ...rest }) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger ? <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger> : null}
      <Panel side="center" {...rest} />
    </RadixDialog.Root>
  );
}

/** Side or bottom sheet built on the same dialog behaviour. `side` is right, left or bottom. */
export function Drawer({ open, onOpenChange, trigger, side = 'right', ...rest }) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger ? <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger> : null}
      <Panel side={side} {...rest} />
    </RadixDialog.Root>
  );
}
