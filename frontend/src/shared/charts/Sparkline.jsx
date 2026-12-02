import { motion } from 'framer-motion';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Tooltip } from '../ui/Tooltip.jsx';
import { ChartFrame, summarize } from './ChartFrame.jsx';
import { toneFill, useChartTheme } from './theme.js';
import { useDrawIn } from './useDrawIn.js';

const W = 100;
const H = 32;

/** A tiny trend line for tiles. `data` is a number array; hover shows each value. Has no visible title. */
export function Sparkline({ data, title, tone = 'accent', unit, loading, height = 32 }) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const draw = useDrawIn();
  const clipId = useId();
  const empty = !data?.length;

  const max = empty ? 1 : Math.max(...data);
  const min = empty ? 0 : Math.min(...data);
  const span = max - min || 1;
  const step = data?.length > 1 ? W / (data.length - 1) : W;
  const points = (data ?? []).map((value, i) => [
    i * step,
    H - 3 - ((value - min) / span) * (H - 6),
  ]);
  const path = points
    .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');

  return (
    <ChartFrame
      bare
      title={title}
      summary={
        empty
          ? undefined
          : summarize(
              t,
              data.map((value, i) => [i + 1, `${value}${unit ? ` ${unit}` : ''}`]),
            )
      }
      loading={loading}
      empty={empty}
      height={height}
    >
      <span className="relative block h-full w-full">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="h-full w-full overflow-visible"
        >
          <defs>
            <clipPath id={clipId}>
              <motion.rect
                x={0}
                y={-H}
                height={H * 3}
                initial={draw.reduced ? false : { width: 0 }}
                animate={{ width: W }}
                transition={draw.transition()}
              />
            </clipPath>
          </defs>
          <path
            d={path}
            fill="none"
            stroke={toneFill(theme, tone)}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            clipPath={`url(#${clipId})`}
          />
        </svg>
        <span className="absolute inset-0 flex">
          {data?.map((value, i) => (
            <Tooltip key={i} content={`${value}${unit ? ` ${unit}` : ''}`}>
              <span className="h-full flex-1" />
            </Tooltip>
          ))}
        </span>
      </span>
    </ChartFrame>
  );
}
