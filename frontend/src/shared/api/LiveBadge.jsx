import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

/** Small "live" or "reconnecting" indicator. The word carries the meaning; the dot is decoration. */
export function LiveBadge({ state }) {
  const { t } = useTranslation();
  return (
    <span role="status" className="inline-flex items-center gap-1 text-caption text-muted">
      <span
        aria-hidden="true"
        className={clsx('h-2 w-2 rounded-pill', state === 'live' ? 'bg-ok' : 'bg-warn')}
      />
      {t(state === 'live' ? 'live.live' : 'live.reconnecting')}
    </span>
  );
}
