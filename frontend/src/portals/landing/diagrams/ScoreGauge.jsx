import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { useEffect } from 'react';
import {
  CountUp,
  chartDraw,
  easing,
  seconds,
  useReducedMotion,
} from '../../../shared/motion/index.js';

const CX = 110;
const CY = 105;
const R = 88;
const STROKE = 14;
const NEEDLE = R - STROKE - 6;
const BANDS = [
  { zone: 'safe', from: 0, to: 35, className: 'stroke-ok/35' },
  { zone: 'watch', from: 35, to: 65, className: 'stroke-warn/35' },
  { zone: 'urgent', from: 65, to: 100, className: 'stroke-crit/35' },
];
const VALUE_STROKE = { safe: 'stroke-ok', watch: 'stroke-warn', urgent: 'stroke-crit' };

const point = (score, radius) => {
  const angle = ((180 - score * 1.8) * Math.PI) / 180;
  return [CX + radius * Math.cos(angle), CY - radius * Math.sin(angle)];
};
const arc = (from, to) => {
  const [sx, sy] = point(from, R);
  const [ex, ey] = point(to, R);
  return `M${sx.toFixed(2)} ${sy.toFixed(2)} A${R} ${R} 0 0 1 ${ex.toFixed(2)} ${ey.toFixed(2)}`;
};

/**
 * Half-circle gauge, 0 to 100, hand-built SVG with no chart library. With no `value` it shows the empty scale.
 * The zone is passed in from the server; the gauge never works out a zone itself.
 */
export function ScoreGauge({ value, zone }) {
  const reduced = useReducedMotion();
  const shown = useMotionValue(reduced || value == null ? (value ?? 0) : 0);
  const tipX = useTransform(shown, (score) => point(score, NEEDLE)[0]);
  const tipY = useTransform(shown, (score) => point(score, NEEDLE)[1]);

  useEffect(() => {
    if (value == null) return undefined;
    if (reduced) {
      shown.set(value);
      return undefined;
    }
    const controls = animate(shown, value, {
      duration: seconds(chartDraw.durationMs),
      ease: easing.out,
    });
    return () => controls.stop();
  }, [value, reduced, shown]);

  return (
    <div className="flex flex-col items-center gap-1" aria-hidden="true">
      <svg viewBox="0 0 220 124" className="h-[124px] w-[220px]" focusable="false">
        {BANDS.map((band) => (
          <path
            key={band.zone}
            d={arc(band.from, band.to)}
            fill="none"
            className={band.className}
            strokeWidth={STROKE}
          />
        ))}
        {value != null ? (
          <motion.path
            key={value}
            d={arc(0, Math.max(value, 0.01))}
            fill="none"
            className={VALUE_STROKE[zone]}
            strokeWidth={STROKE}
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: reduced ? 0 : seconds(chartDraw.durationMs), ease: easing.out }}
          />
        ) : null}
        <motion.line
          x1={CX}
          y1={CY}
          x2={tipX}
          y2={tipY}
          className="stroke-ink"
          strokeWidth={3}
          strokeLinecap="round"
        />
        <circle cx={CX} cy={CY} r={6} className="fill-ink" />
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
        {value == null ? (
          <span className="text-muted">{'\u00a0'}</span>
        ) : (
          <CountUp key={value} value={value} />
        )}
      </p>
    </div>
  );
}
