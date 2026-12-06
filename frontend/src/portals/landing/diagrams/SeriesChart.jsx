import { motion, useInView } from 'framer-motion';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { chartDraw, easing, seconds, useReducedMotion } from '../../../shared/motion/index.js';

const DEFAULT_W = 400;
const H = 240;
const LEFT = 48;
const RIGHT = 16;
const TOP = 24;
const BOTTOM = 36;
const TOP_VALUE = 1200;
const TICKS = [0, 400, 800, 1200];

/**
 * Hand-built line and area chart of one yearly series. The axis starts at zero and every point is labelled,
 * so colour is not the only cue. Draws in once when it scrolls into view. No Recharts.
 * @param {{series: Array<{year:number, value:number}>}} props
 */
export function SeriesChart({ series }) {
  const { i18n } = useTranslation();
  const reduced = useReducedMotion();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });
  const clipId = useId();
  // One viewBox unit is one pixel, so text keeps its size on every screen. The width is measured before paint.
  const [W, setW] = useState(DEFAULT_W);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const measure = () => setW(Math.max(280, Math.round(element.getBoundingClientRect().width)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const number = new Intl.NumberFormat(i18n.language);

  const x = (i) => LEFT + (i * (W - LEFT - RIGHT)) / (series.length - 1);
  const y = (value) => TOP + (1 - value / TOP_VALUE) * (H - TOP - BOTTOM);
  const points = series.map((point, i) => [x(i), y(point.value)]);
  const line = points.map(([px, py], i) => `${i ? 'L' : 'M'}${px} ${py}`).join(' ');
  const area = `${line} L${x(series.length - 1)} ${y(0)} L${x(0)} ${y(0)} Z`;
  const last = series.length - 1;

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${W} ${H}`}
      className="w-full max-w-[480px]"
      style={{ height: H }}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={clipId}>
          <motion.rect
            x={0}
            y={0}
            height={H}
            initial={{ width: reduced ? W : 0 }}
            animate={{ width: reduced || inView ? W : 0 }}
            transition={{ duration: reduced ? 0 : seconds(chartDraw.durationMs), ease: easing.out }}
          />
        </clipPath>
      </defs>
      {TICKS.map((tick) => (
        <g key={tick}>
          <line
            x1={LEFT}
            x2={W - RIGHT}
            y1={y(tick)}
            y2={y(tick)}
            className="stroke-line"
            strokeWidth={1}
          />
          <text
            x={LEFT - 8}
            y={y(tick) + 4}
            textAnchor="end"
            className="fill-muted font-mono text-[13px]"
          >
            {number.format(tick)}
          </text>
        </g>
      ))}
      <g clipPath={`url(#${clipId})`}>
        <path d={area} className="fill-accent/15" />
        <path
          d={line}
          fill="none"
          className="stroke-accent"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {points.map(([px, py], i) => (
          <g key={series[i].year}>
            <circle
              cx={px}
              cy={py}
              r={i === last ? 6 : 4}
              className="fill-surface stroke-accent"
              strokeWidth={2.5}
            />
            <text
              x={px}
              y={py - 12}
              textAnchor={i === 0 ? 'start' : i === last ? 'end' : 'middle'}
              className={
                i === last
                  ? 'fill-ink font-mono text-[14px] font-semibold'
                  : 'fill-ink font-mono text-[13px]'
              }
            >
              {number.format(series[i].value)}
            </text>
          </g>
        ))}
      </g>
      {series.map((point, i) => (
        <text
          key={point.year}
          x={x(i)}
          y={H - 12}
          textAnchor="middle"
          className="fill-muted font-mono text-[13px]"
        >
          {point.year}
        </text>
      ))}
    </svg>
  );
}
