import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Tooltip } from '../ui/Tooltip.jsx';
import { ChartFrame, summarize } from './ChartFrame.jsx';
import { rgb, useChartTheme } from './theme.js';
import { useDrawIn } from './useDrawIn.js';

/** Largest tint, chosen so the ink number on top stays at least 4.5:1 in both themes. */
const MAX_ALPHA = 0.45;

/** Grid of counts. `values[row][col]`. Each cell prints its number, so shade is never the only cue. */
export function Heatmap({ rows, cols, values, title, subtitle, loading, className, action }) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const draw = useDrawIn();
  const empty = !rows?.length || !cols?.length;
  const max = empty ? 1 : Math.max(...values.flat(), 1);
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
              rows.map((row, r) => [
                row,
                cols.map((col, c) => `${col} ${values[r][c]}`).join(', '),
              ]),
            )
      }
      loading={loading}
      empty={empty}
      height={empty ? 120 : (rows.length + 1) * rowHeight}
      className={className}
    >
      <div
        className="grid gap-1 text-body-sm"
        style={{
          gridTemplateColumns: `minmax(72px,auto) repeat(${cols?.length ?? 0}, minmax(0,1fr))`,
        }}
      >
        <span />
        {cols?.map((col) => (
          <span key={col} className="truncate text-center text-caption text-muted">
            {col}
          </span>
        ))}
        {rows?.map((row, r) => (
          <div key={row} className="contents">
            <span className="flex items-center truncate pe-2 text-muted">{row}</span>
            {cols.map((col, c) => (
              <Tooltip key={col} content={`${row}, ${col}: ${values[r][c]}`}>
                <motion.span
                  className="flex items-center justify-center rounded-[6px] font-mono text-caption text-ink"
                  style={{
                    height: rowHeight - 4,
                    background: rgb(
                      theme,
                      'accent',
                      0.06 + (values[r][c] / max) * (MAX_ALPHA - 0.06),
                    ),
                  }}
                  initial={draw.reduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={draw.transition((r + c) * 0.5)}
                >
                  {values[r][c]}
                </motion.span>
              </Tooltip>
            ))}
          </div>
        ))}
      </div>
    </ChartFrame>
  );
}
