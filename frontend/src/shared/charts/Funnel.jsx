import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Tooltip } from '../ui/Tooltip.jsx';
import { ChartFrame, summarize } from './ChartFrame.jsx';
import { rgb, useChartTheme } from './theme.js';
import { useDrawIn } from './useDrawIn.js';

/** Stages from first to last. `stages` is [{ label, value }]. Each row prints its count and share of the first stage. */
export function Funnel({ stages, title, subtitle, loading, className, action }) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const draw = useDrawIn();
  const empty = !stages?.length;
  const top = empty ? 1 : Math.max(stages[0].value, 1);
  const rowHeight = 44;
  const share = (value) => `${Math.round((value / top) * 100)}%`;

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
              stages.map((stage) => [stage.label, `${stage.value} (${share(stage.value)})`]),
            )
      }
      loading={loading}
      empty={empty}
      height={empty ? 120 : stages.length * rowHeight}
      className={className}
    >
      <ul className="flex h-full flex-col justify-between">
        {stages?.map((stage, index) => (
          <Tooltip
            key={stage.label}
            content={`${stage.label}: ${stage.value} (${share(stage.value)})`}
          >
            <li
              className="grid grid-cols-[minmax(96px,42%)_1fr_auto] items-center gap-3 text-body-sm"
              style={{ height: rowHeight }}
            >
              <span className="break-words leading-tight text-ink">{stage.label}</span>
              <span className="flex min-h-8 justify-center">
                <motion.span
                  className="block h-full rounded-ctl"
                  style={{
                    width: `${(stage.value / top) * 100}%`,
                    background: rgb(
                      theme,
                      'accent',
                      0.35 + 0.65 * (1 - index / Math.max(stages.length, 1)),
                    ),
                    borderInline: `3px solid ${rgb(theme, 'accent')}`,
                  }}
                  initial={draw.reduced ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={draw.transition(index)}
                />
              </span>
              <span className="text-end font-mono text-ink">
                {stage.value} <span className="text-caption text-muted">{share(stage.value)}</span>
              </span>
            </li>
          </Tooltip>
        ))}
      </ul>
    </ChartFrame>
  );
}
