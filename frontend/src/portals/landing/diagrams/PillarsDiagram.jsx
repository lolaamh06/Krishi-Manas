import { motion, useInView } from 'framer-motion';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { PILLARS } from '../data/pillars.js';
import { draw, fade, useDiagram } from './motion.js';

const ZONES = [
  { zone: 'safe', fill: 'fill-ok/15', stroke: 'stroke-ok' },
  { zone: 'watch', fill: 'fill-warn/15', stroke: 'stroke-warn' },
  { zone: 'urgent', fill: 'fill-crit/15', stroke: 'stroke-crit' },
];

function Pillar({ x, y, w, pillar, d, delay }) {
  const { t } = useTranslation();
  return (
    <motion.g initial={d.initial} animate={d.animate} variants={fade(d.at(delay, 300))}>
      <rect
        x={x}
        y={y}
        width={w}
        height="52"
        rx="10"
        className="fill-surface stroke-line-strong"
        strokeWidth={1.5}
      />
      <text x={x + 12} y={y + 23} className="fill-ink text-[14px] font-medium">
        {t(`landing.score.${pillar.id}.short`)}
      </text>
      <text x={x + 12} y={y + 44} className="fill-muted font-mono text-[12px]">
        {t('landing.score.pointsMax', { n: pillar.weight })}
      </text>
    </motion.g>
  );
}

function ZoneChip({ x, y, w, zone, d, delay }) {
  const { t } = useTranslation();
  return (
    <motion.g initial={d.initial} animate={d.animate} variants={fade(d.at(delay, 300))}>
      <rect
        x={x}
        y={y}
        width={w}
        height="44"
        rx="22"
        className={`${zone.fill} ${zone.stroke}`}
        strokeWidth={2}
      />
      <text
        x={x + w / 2}
        y={y + 20}
        textAnchor="middle"
        className="fill-ink text-[13px] font-medium"
      >
        {t(`zone.${zone.zone}`)}
      </text>
      <text
        x={x + w / 2}
        y={y + 37}
        textAnchor="middle"
        className="fill-muted font-mono text-[12px]"
      >
        {t(`landing.score.zones.${zone.zone}`)}
      </text>
    </motion.g>
  );
}

function Link({ path, d, delay }) {
  return (
    <motion.path
      d={path}
      fill="none"
      className="stroke-accent/60"
      strokeWidth={2}
      strokeLinecap="round"
      initial={d.initial}
      animate={d.animate}
      variants={draw(d.at(delay, 600))}
    />
  );
}

function Hub({ cx, cy, r = 50, d }) {
  const { t } = useTranslation();
  return (
    <motion.g initial={d.initial} animate={d.animate} variants={fade(d.at(500, 300))}>
      <circle cx={cx} cy={cy} r={r} className="fill-accent" />
      <text
        x={cx}
        y={cy - 2}
        textAnchor="middle"
        className="fill-on-accent font-display text-[18px] font-semibold"
      >
        {t('landing.score.diagramScore')}
      </text>
      <text x={cx} y={cy + 18} textAnchor="middle" className="fill-on-accent font-mono text-[12px]">
        {t('landing.score.diagramRange')}
      </text>
    </motion.g>
  );
}

/** Wide layout: pillars on the left, the score in the middle, the three zones on the right. */
function Wide({ d }) {
  const ys = [4, 72, 140, 208];
  return (
    <svg
      viewBox="0 0 640 276"
      className="hidden h-auto w-full md:block"
      aria-hidden="true"
      focusable="false"
    >
      {ys.map((y, i) => (
        <Link
          key={y}
          path={`M180 ${y + 28} C250 ${y + 28}, 240 136, 270 136`}
          d={d}
          delay={200 + i * 100}
        />
      ))}
      {ZONES.map((zone, i) => (
        <Link
          key={zone.zone}
          path={`M370 136 C410 136, 410 ${52 + i * 84}, 450 ${52 + i * 84}`}
          d={d}
          delay={900 + i * 100}
        />
      ))}
      {PILLARS.map((pillar, i) => (
        <Pillar key={pillar.id} x={0} y={ys[i]} w={180} pillar={pillar} d={d} delay={i * 100} />
      ))}
      <Hub cx={320} cy={136} d={d} />
      {ZONES.map((zone, i) => (
        <ZoneChip
          key={zone.zone}
          x={450}
          y={30 + i * 84}
          w={190}
          zone={zone}
          d={d}
          delay={1100 + i * 100}
        />
      ))}
    </svg>
  );
}

/** Narrow layout: pillars in a column, the score beside them, the three zones in a row below. */
function Narrow({ d }) {
  const ys = [0, 68, 136, 204];
  return (
    <svg
      viewBox="0 0 320 392"
      className="mx-auto h-auto w-full max-w-sm md:hidden"
      aria-hidden="true"
      focusable="false"
    >
      {ys.map((y, i) => (
        <Link
          key={y}
          path={`M170 ${y + 28} C200 ${y + 28}, 190 122, 220 122`}
          d={d}
          delay={200 + i * 100}
        />
      ))}
      {ZONES.map((zone, i) => (
        <Link
          key={zone.zone}
          path={`M262 166 C262 240, ${i * 108 + 52} 250, ${i * 108 + 52} 300`}
          d={d}
          delay={900 + i * 100}
        />
      ))}
      {PILLARS.map((pillar, i) => (
        <Pillar key={pillar.id} x={0} y={ys[i]} w={170} pillar={pillar} d={d} delay={i * 100} />
      ))}
      <Hub cx={262} cy={122} r={44} d={d} />
      {ZONES.map((zone, i) => (
        <ZoneChip
          key={zone.zone}
          x={i * 108}
          y={300}
          w={104}
          zone={zone}
          d={d}
          delay={1100 + i * 100}
        />
      ))}
    </svg>
  );
}

/** Hand-built diagram of the four pillars feeding one score, which falls in one of three zones. */
export function PillarsDiagram() {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, margin: '0px 0px -15% 0px' });
  const d = useDiagram(seen);
  return (
    <div ref={ref} aria-hidden="true">
      <Wide d={d} />
      <Narrow d={d} />
    </div>
  );
}
