import clsx from 'clsx';
import { motion } from 'framer-motion';
import { Check, Minus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../ui/Icon.jsx';
import { Tooltip } from '../ui/Tooltip.jsx';
import { ChartFrame, summarize } from './ChartFrame.jsx';
import { useDrawIn } from './useDrawIn.js';

const STATUS = {
  done: { icon: Check, className: 'bg-ok/15 text-ok-text' },
  missed: { icon: X, className: 'bg-crit/15 text-crit-text' },
  upcoming: { icon: Minus, className: 'bg-ink/10 text-muted' },
};

/** Check-in history as a row of cells. `days` is [{ label, status: done | missed | upcoming }]. Each status has its own icon. */
export function StreakStrip({ days, title, subtitle, loading, className, action }) {
  const { t } = useTranslation();
  const draw = useDrawIn();
  const empty = !days?.length;

  return (
    <ChartFrame
      action={action}
      title={title}
      subtitle={subtitle}
      summary={
        empty
          ? undefined
          : summarize(
              t,
              days.map((day) => [day.label, t(`chart.status.${day.status}`)]),
            )
      }
      loading={loading}
      empty={empty}
      height={44}
      legend={Object.keys(STATUS).map((status) => ({
        label: t(`chart.status.${status}`),
        className: STATUS[status].className,
      }))}
      className={className}
    >
      <ul className="flex h-full items-center gap-1">
        {days?.map((day, index) => (
          <Tooltip key={day.label} content={`${day.label}: ${t(`chart.status.${day.status}`)}`}>
            <motion.li
              className={clsx(
                'flex h-9 min-w-0 flex-1 items-center justify-center rounded-[8px]',
                STATUS[day.status].className,
              )}
              initial={draw.reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={draw.transition(index * 0.5)}
            >
              <Icon icon={STATUS[day.status].icon} size={16} />
            </motion.li>
          </Tooltip>
        ))}
      </ul>
    </ChartFrame>
  );
}
