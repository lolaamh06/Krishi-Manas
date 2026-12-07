import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Tooltip } from '../ui/Tooltip.jsx';
import { ChartFrame, summarize } from './ChartFrame.jsx';
import { rgb, toneFill, useChartTheme } from './theme.js';
import { useDrawIn } from './useDrawIn.js';

/** Ranked bars. `data` is [{ label, value, tone? }]. Each row prints its value, so colour is never the only cue. */
export function HorizontalBars({ data, title, subtitle, unit, loading, className, action }) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const draw = useDrawIn();
  const empty = !data?.length;
  const max = empty ? 1 : Math.max(...data.map((row) => row.value), 1);
  const rowHeight = 36;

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
              data.map((row) => [row.label, `${row.value}${unit ? ` ${unit}` : ''}`]),
            )
      }
      loading={loading}
      empty={empty}
      height={empty ? 120 : data.length * rowHeight}
      className={className}
    >
      <ul className="flex h-full flex-col justify-between">
        {data?.map((row, index) => (
          <Tooltip key={row.label} content={`${row.label}: ${row.value}${unit ? ` ${unit}` : ''}`}>
            <li
              className="grid grid-cols-[minmax(96px,42%)_1fr_auto] items-center gap-3 text-body-sm"
              style={{ height: rowHeight }}
            >
              <span className="break-words leading-tight text-ink">{row.label}</span>
              <span
                className="h-3 overflow-hidden rounded-pill"
                style={{ background: rgb(theme, 'ink', 0.1) }}
              >
                <motion.span
                  className="block h-full origin-left rounded-pill"
                  style={{
                    width: `${(row.value / max) * 100}%`,
                    background: toneFill(theme, row.tone ?? 'accent'),
                  }}
                  initial={draw.reduced ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={draw.transition(index)}
                />
              </span>
              <span className="font-mono text-ink">
                {row.value}
                {unit ? <span className="text-caption text-muted"> {unit}</span> : null}
              </span>
            </li>
          </Tooltip>
        ))}
      </ul>
    </ChartFrame>
  );
}
