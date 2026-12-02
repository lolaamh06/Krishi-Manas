import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { CountUp, chartDraw, easing, seconds } from '../motion/index.js';
import { Tooltip } from '../ui/Tooltip.jsx';
import { ZoneChip } from '../ui/ZoneChip.jsx';
import { ChartFrame } from './ChartFrame.jsx';
import { rgb, useChartTheme, ZONE_BANDS, zoneFill } from './theme.js';
import { useDrawIn } from './useDrawIn.js';

const CX = 110;
const CY = 105;
const R = 88;
const STROKE = 14;
const NEEDLE = R - STROKE - 6;

const point = (score, radius) => {
  const angle = ((180 - score * 1.8) * Math.PI) / 180;
  return [CX + radius * Math.cos(angle), CY - radius * Math.sin(angle)];
};

const arc = (from, to, radius = R) => {
  const [sx, sy] = point(from, radius);
  const [ex, ey] = point(to, radius);
  return `M${sx.toFixed(2)} ${sy.toFixed(2)} A${radius} ${radius} 0 0 1 ${ex.toFixed(2)} ${ey.toFixed(2)}`;
};

/**
 * Half-circle gauge from 0 to 100 with three zone arcs, a value arc and an animated needle.
 * `zone` comes from the server; the gauge only draws it, as a word and an icon as well as a colour.
 */
export function RadialGauge({ value, zone, title, subtitle, loading, className, action }) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const draw = useDrawIn();
  const label = t('chart.gaugeSummary', { value, zone: t(`zone.${zone}`) });

  // The needle tip follows an animated score, so it always pivots on the hub.
  const shown = useMotionValue(draw.reduced ? value : 0);
  const tipX = useTransform(shown, (score) => point(score, NEEDLE)[0]);
  const tipY = useTransform(shown, (score) => point(score, NEEDLE)[1]);
  useEffect(() => {
    if (draw.reduced) {
      shown.set(value);
      return undefined;
    }
    const controls = animate(shown, value, {
      duration: seconds(chartDraw.durationMs),
      ease: easing.out,
    });
    return () => controls.stop();
  }, [value, draw.reduced, shown]);

  return (
    <ChartFrame
      action={action}
      title={title}
      subtitle={subtitle}
      summary={label}
      loading={loading}
      height={214}
      className={className}
    >
      <div className="flex h-full flex-col items-center justify-between">
        <Tooltip content={label}>
          <div className="flex flex-col items-center gap-1">
            <svg viewBox="0 0 220 124" className="h-[124px] w-[220px]">
              {ZONE_BANDS.map((band) => (
                <path
                  key={band.zone}
                  d={arc(band.from, band.to)}
                  fill="none"
                  stroke={zoneFill(theme, band.zone, 0.35)}
                  strokeWidth={STROKE}
                />
              ))}
              <motion.path
                d={arc(0, Math.max(value, 0.01))}
                fill="none"
                stroke={zoneFill(theme, zone)}
                strokeWidth={STROKE}
                strokeLinecap="butt"
                initial={draw.reduced ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={draw.transition()}
              />
              <motion.line
                x1={CX}
                y1={CY}
                x2={tipX}
                y2={tipY}
                stroke={rgb(theme, 'ink')}
                strokeWidth={3}
                strokeLinecap="round"
              />
              <circle cx={CX} cy={CY} r={6} fill={rgb(theme, 'ink')} />
              <text
                x={CX - R}
                y={CY + 16}
                textAnchor="middle"
                className="fill-muted font-mono text-[11px]"
              >
                0
              </text>
              <text
                x={CX + R}
                y={CY + 16}
                textAnchor="middle"
                className="fill-muted font-mono text-[11px]"
              >
                100
              </text>
            </svg>
            <p className="font-display text-h1 leading-none text-ink">
              <CountUp value={value} />
            </p>
          </div>
        </Tooltip>
        <ZoneChip zone={zone} />
      </div>
    </ChartFrame>
  );
}
