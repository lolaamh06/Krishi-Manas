import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { draw, fade, useDiagram } from './motion.js';

const frame = 'h-auto w-full max-w-sm';

/** Step 1: a phone with three questions. Two are answered, one is skipped. */
export function CheckInDiagram({ active }) {
  const d = useDiagram(active);
  const rows = [
    { y: 62, state: 'tick', delay: 150 },
    { y: 104, state: 'skip', delay: 450 },
    { y: 146, state: 'tick', delay: 750 },
  ];
  return (
    <svg viewBox="0 0 320 240" className={frame} aria-hidden="true" focusable="false">
      <rect
        x="100"
        y="12"
        width="120"
        height="216"
        rx="18"
        className="fill-surface stroke-line-strong"
        strokeWidth={2}
      />
      <rect x="132" y="22" width="56" height="6" rx="3" className="fill-line-strong" />
      {rows.map((row) => (
        <g key={row.y}>
          <rect
            x="114"
            y={row.y}
            width="92"
            height="28"
            rx="8"
            className={row.state === 'skip' ? 'fill-none stroke-line-strong' : 'fill-ink/10'}
            strokeDasharray={row.state === 'skip' ? '4 4' : undefined}
            strokeWidth={1.5}
          />
          {row.state === 'tick' ? (
            <motion.path
              d={`M184 ${row.y + 14} l6 6 l12 -13`}
              fill="none"
              className="stroke-ok"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={d.initial}
              animate={d.animate}
              variants={draw(d.at(row.delay))}
            />
          ) : (
            <motion.path
              d={`M186 ${row.y + 14} h16 m-6 -6 l6 6 l-6 6`}
              fill="none"
              className="stroke-muted"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={d.initial}
              animate={d.animate}
              variants={draw(d.at(row.delay))}
            />
          )}
        </g>
      ))}
      <motion.rect
        x="114"
        y="190"
        width="92"
        height="28"
        rx="8"
        className="fill-accent"
        initial={d.initial}
        animate={d.animate}
        variants={fade(d.at(1000))}
      />
    </svg>
  );
}

const CX = 160;
const CY = 150;
const R = 100;
const polar = (deg, radius = R) => {
  const angle = (deg * Math.PI) / 180;
  return [CX + radius * Math.cos(angle), CY - radius * Math.sin(angle)];
};
const arcPath = (from, to) => {
  const [sx, sy] = polar(180 - from * 1.8);
  const [ex, ey] = polar(180 - to * 1.8);
  return `M${sx.toFixed(1)} ${sy.toFixed(1)} A${R} ${R} 0 0 1 ${ex.toFixed(1)} ${ey.toFixed(1)}`;
};

/** Step 2: a gauge with three zones. The needle swings across and comes to rest. No score is shown. */
export function ScoreDiagram({ active }) {
  const { t } = useTranslation();
  const d = useDiagram(active);
  return (
    <svg viewBox="0 0 320 240" className={frame} aria-hidden="true" focusable="false">
      <path d={arcPath(0, 35)} fill="none" className="stroke-ok" strokeWidth={16} />
      <path d={arcPath(35, 65)} fill="none" className="stroke-warn" strokeWidth={16} />
      <path d={arcPath(65, 100)} fill="none" className="stroke-crit" strokeWidth={16} />
      <motion.g
        style={{ transformOrigin: `${CX}px ${CY}px`, transformBox: 'view-box' }}
        initial={{ rotate: d.reduced ? 52 : -84 }}
        animate={{ rotate: d.animate === 'on' ? 52 : -84 }}
        transition={d.at(150, 1100)}
      >
        <line
          x1={CX}
          y1={CY}
          x2={CX}
          y2={CY - 82}
          className="stroke-ink"
          strokeWidth={4}
          strokeLinecap="round"
        />
      </motion.g>
      <circle cx={CX} cy={CY} r={9} className="fill-ink" />
      {[
        { zone: 'safe', x: 20, shape: <circle cx="12" cy="12" r="6" className="fill-ok" /> },
        {
          zone: 'watch',
          x: 118,
          shape: <rect x="6" y="6" width="12" height="12" className="fill-warn" />,
        },
        { zone: 'urgent', x: 216, shape: <path d="M12 5 L19 19 H5 Z" className="fill-crit" /> },
      ].map((chip, i) => (
        <motion.g
          key={chip.zone}
          transform={`translate(${chip.x} 188)`}
          initial={d.initial}
          animate={d.animate}
          variants={fade(d.at(900 + i * 120))}
        >
          <rect
            x="0"
            y="0"
            width="84"
            height="32"
            rx="16"
            className="fill-surface stroke-line-strong"
            strokeWidth={1.5}
          />
          <g transform="translate(6 4)">{chip.shape}</g>
          <text x="52" y="21" textAnchor="middle" className="fill-ink text-[13px] font-medium">
            {t(`zone.${chip.zone}`)}
          </text>
        </motion.g>
      ))}
    </svg>
  );
}

/** Step 3: an alert goes to the Mitra. With no reply in time it goes on to the admin. */
export function AlertDiagram({ active }) {
  const { t } = useTranslation();
  const d = useDiagram(active);
  const nodes = [
    { x: 48, label: t('landing.explain.farmer'), tone: 'stroke-ok' },
    { x: 160, label: t('landing.explain.mitra'), tone: 'stroke-accent' },
    { x: 272, label: t('landing.explain.admin'), tone: 'stroke-info' },
  ];
  return (
    <svg viewBox="0 0 320 240" className={frame} aria-hidden="true" focusable="false">
      <motion.path
        d="M76 100 H132"
        fill="none"
        className="stroke-accent"
        strokeWidth={3}
        strokeLinecap="round"
        initial={d.initial}
        animate={d.animate}
        variants={draw(d.at(200))}
      />
      <motion.path
        d="M126 92 l8 8 l-8 8"
        fill="none"
        className="stroke-accent"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={d.initial}
        animate={d.animate}
        variants={fade(d.at(560))}
      />
      <motion.path
        d="M188 100 H244"
        fill="none"
        className="stroke-info"
        strokeWidth={3}
        strokeDasharray="6 6"
        strokeLinecap="round"
        initial={d.initial}
        animate={d.animate}
        variants={fade(d.at(1000))}
      />
      <motion.text
        x="216"
        y="190"
        textAnchor="middle"
        className="fill-muted text-[13px]"
        initial={d.initial}
        animate={d.animate}
        variants={fade(d.at(1100))}
      >
        {t('landing.explain.notResponded')}
      </motion.text>
      <motion.path
        d="M216 112 V176"
        fill="none"
        className="stroke-muted"
        strokeWidth={1.5}
        strokeDasharray="3 4"
        initial={d.initial}
        animate={d.animate}
        variants={fade(d.at(1100))}
      />
      {nodes.map((node, i) => (
        <motion.g
          key={node.x}
          initial={d.initial}
          animate={d.animate}
          variants={fade(d.at(i * 400, 300))}
        >
          <circle
            cx={node.x}
            cy="100"
            r="28"
            className={`fill-surface ${node.tone}`}
            strokeWidth={3}
          />
          <circle cx={node.x} cy="92" r="8" className="fill-ink" />
          <path d={`M${node.x - 14} 118 a14 12 0 0 1 28 0 Z`} className="fill-ink" />
          <text x={node.x} y="150" textAnchor="middle" className="fill-ink text-[13px] font-medium">
            {node.label}
          </text>
        </motion.g>
      ))}
    </svg>
  );
}
