import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../../../shared/ui/index.js';

const PRIORITY_TONE = { critical: 'crit', high: 'warn', normal: 'neutral' };

export function PriorityBadge({ priority }) {
  const { t } = useTranslation();
  return <Badge tone={PRIORITY_TONE[priority]}>{t(`mitra.priority.${priority}`)}</Badge>;
}

export function StatusBadge({ status }) {
  const { t } = useTranslation();
  return <Badge tone={status === 'resolved' ? 'ok' : 'info'}>{t(`mitra.status.${status}`)}</Badge>;
}

/** Minutes left until `deadline`, as text. Overdue reads as overdue; the word, not the colour, carries it. */
export function AckCountdown({ deadline }) {
  const { t } = useTranslation();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  if (!deadline) return null;
  const minutes = Math.ceil((new Date(deadline).getTime() - now) / 60_000);
  return (
    <span className={minutes <= 0 ? 'font-semibold text-crit-text' : 'text-body-sm text-muted'}>
      {minutes <= 0 ? t('mitra.case.overdue') : t('mitra.case.dueIn', { minutes })}
    </span>
  );
}
