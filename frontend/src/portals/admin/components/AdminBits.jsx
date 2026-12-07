import { useTranslation } from 'react-i18next';
import { errorText } from '../../../shared/api/errors.js';
import { Button, Dialog } from '../../../shared/ui/index.js';

/** Full-width page header. `actions` sits at the end. */
export function PageHeader({ title, subtitle, actions }) {
  return (
    <header className="col-span-12 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="font-display text-h1 text-ink">{title}</h1>
        {subtitle ? <p className="text-body text-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

/** Previous and next for server-side paging. */
export function Pager({ page, limit, total, onPage }) {
  const { t } = useTranslation();
  const last = Math.max(1, Math.ceil(total / limit));
  return (
    <nav aria-label={t('admin.pager.label')} className="flex items-center justify-between gap-3">
      <p className="text-body-sm text-muted" aria-live="polite">
        {t('admin.pager.status', { page, last, total })}
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          {t('admin.pager.previous')}
        </Button>
        <Button variant="secondary" disabled={page >= last} onClick={() => onPage(page + 1)}>
          {t('admin.pager.next')}
        </Button>
      </div>
    </nav>
  );
}

/**
 * Confirm dialog for an admin action. `mutation` is a TanStack mutation; its error shows inside the dialog and
 * the dialog stays open on failure so nothing is lost.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  danger = false,
  disabled = false,
  mutation,
  onConfirm,
  children,
}) {
  const { t } = useTranslation();
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            loading={mutation?.isPending}
            disabled={disabled}
            onClick={onConfirm}
          >
            {confirmLabel ?? t('common.confirm')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {children}
        {mutation?.isError ? (
          <p role="alert" className="text-body-sm font-medium text-crit-text">
            {errorText(t, mutation.error)}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}

/** A date formatter that follows the active language. */
export function useDateFormat() {
  const { i18n } = useTranslation();
  const format = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  return (value) => (value ? format.format(new Date(value)) : '');
}

/** Maps a zone name to a chart tone. */
export const ZONE_TONE = { safe: 'ok', watch: 'warn', urgent: 'crit' };
