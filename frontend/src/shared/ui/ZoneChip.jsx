import clsx from 'clsx';
import { Eye, ShieldCheck, TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Icon } from './Icon.jsx';

const ZONES = {
  safe: { icon: ShieldCheck, className: 'bg-ok/15 text-ok-text' },
  watch: { icon: Eye, className: 'border border-warn-text bg-warn-chip text-on-warn-chip' },
  urgent: { icon: TriangleAlert, className: 'bg-crit/15 text-crit-text' },
};

/** Zone label. Colour is never the only cue: each zone has its own icon and word. */
export function ZoneChip({ zone, className }) {
  const { t } = useTranslation();
  const { icon, className: tone } = ZONES[zone];
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-pill px-3 py-1 text-body-sm font-semibold',
        tone,
        className,
      )}
    >
      <Icon icon={icon} size={16} />
      {t(`zone.${zone}`)}
    </span>
  );
}
