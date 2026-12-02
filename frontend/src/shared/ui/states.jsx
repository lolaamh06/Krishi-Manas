import clsx from 'clsx';
import { Inbox, TriangleAlert, WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button.jsx';
import { Icon } from './Icon.jsx';

function StateShell({ icon, title, body, action, role, tone, className }) {
  return (
    <div
      role={role}
      className={clsx('flex flex-col items-center gap-2 px-4 py-8 text-center', className)}
    >
      <span className={clsx('rounded-pill bg-ink/10 p-3', tone)}>
        <Icon icon={icon} size={24} />
      </span>
      <p className="font-display text-h3 text-ink">{title}</p>
      {body ? <p className="max-w-sm text-body-sm text-muted">{body}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

/** Nothing to show yet. */
export function EmptyState({ icon = Inbox, title, body, action, className }) {
  const { t } = useTranslation();
  return (
    <StateShell
      icon={icon}
      title={title ?? t('state.emptyTitle')}
      body={body ?? t('state.emptyBody')}
      action={action}
      tone="text-muted"
      className={className}
    />
  );
}

/** Something failed. Announced to assistive technology. */
export function ErrorState({ title, body, onRetry, className }) {
  const { t } = useTranslation();
  return (
    <StateShell
      role="alert"
      icon={TriangleAlert}
      title={title ?? t('state.errorTitle')}
      body={body ?? t('state.errorBody')}
      action={
        onRetry ? (
          <Button variant="secondary" onClick={onRetry}>
            {t('common.retry')}
          </Button>
        ) : null
      }
      tone="text-crit-text"
      className={className}
    />
  );
}

/** The device is offline. */
export function OfflineState({ onRetry, className }) {
  const { t } = useTranslation();
  return (
    <StateShell
      role="status"
      icon={WifiOff}
      title={t('state.offlineTitle')}
      body={t('state.offlineBody')}
      action={
        onRetry ? (
          <Button variant="secondary" onClick={onRetry}>
            {t('common.retry')}
          </Button>
        ) : null
      }
      tone="text-warn-text"
      className={className}
    />
  );
}
