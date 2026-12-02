import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { CountUp } from '../motion/index.js';
import { Tooltip } from '../ui/Tooltip.jsx';
import { ChartFrame } from './ChartFrame.jsx';
import { rgb, toneFill, useChartTheme } from './theme.js';
import { useDrawIn } from './useDrawIn.js';

const SIZE = 140;
const STROKE = 12;
const RADIUS = (SIZE - STROKE) / 2;

function Ring({ fraction, tone, children, label }) {
  const theme = useChartTheme();
  const draw = useDrawIn();
  return (
    <Tooltip content={label}>
      <div className="relative mx-auto" style={{ width: SIZE, height: SIZE }}>
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-full w-full -rotate-90">
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={rgb(theme, 'ink', 0.12)}
            strokeWidth={STROKE}
          />
          <motion.circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={toneFill(theme, tone)}
            strokeWidth={STROKE}
            strokeLinecap="round"
            initial={draw.reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: Math.max(fraction, 0.001) }}
            transition={draw.transition()}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {children}
        </div>
      </div>
    </Tooltip>
  );
}

/** A 0 to 100 completion ring. The number in the middle is the second cue. */
export function ProgressRing({
  value,
  title,
  subtitle,
  caption,
  tone = 'accent',
  loading,
  className,
  action,
}) {
  const { t } = useTranslation();
  const label = t('chart.progressSummary', { value });
  return (
    <ChartFrame
      action={action}
      title={title}
      subtitle={subtitle}
      summary={label}
      loading={loading}
      height={SIZE}
      shape="circle"
      className={className}
    >
      <Ring fraction={value / 100} tone={tone} label={label}>
        <span className="font-display text-h2 text-ink">
          <CountUp value={value} />%
        </span>
        {caption ? <span className="text-caption text-muted">{caption}</span> : null}
      </Ring>
    </ChartFrame>
  );
}

const clock = (total) =>
  `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;

/**
 * Time left to act, as a ring that shrinks plus mm:ss text. It does not tick by itself:
 * the owner passes the new `remainingSeconds`, so assistive technology is not flooded with updates.
 */
export function CountdownRing({
  remainingSeconds,
  totalSeconds,
  title,
  subtitle,
  caption,
  loading,
  className,
  action,
}) {
  const { t } = useTranslation();
  const fraction = totalSeconds ? remainingSeconds / totalSeconds : 0;
  const tone = fraction > 0.5 ? 'ok' : fraction > 0.2 ? 'warn' : 'crit';
  const label = t('chart.countdownSummary', { time: clock(remainingSeconds) });
  return (
    <ChartFrame
      action={action}
      title={title}
      subtitle={subtitle}
      summary={label}
      loading={loading}
      height={SIZE}
      shape="circle"
      className={className}
    >
      <Ring fraction={fraction} tone={tone} label={label}>
        <span className="font-mono text-h2 text-ink">{clock(remainingSeconds)}</span>
        {caption ? <span className="text-caption text-muted">{caption}</span> : null}
      </Ring>
    </ChartFrame>
  );
}
