import { ZONE_TOKEN } from './zones.js';

const FILL = {
  ok: 'fill-ok',
  warn: 'fill-warn',
  crit: 'fill-crit',
  'line-strong': 'fill-line-strong',
};

const HALF_W = 36;
const HALF_H = 18;
const DEPTH = 10;

/**
 * Static isometric plots. This is the 2D fallback for every 3D scene and is also what shows
 * before a scene has loaded. Colours come from the zone tokens through Tailwind classes.
 * @param {{layout: string[][], className?: string}} props
 */
export function PlotGrid({ layout, className }) {
  const rows = layout.length;
  const cols = layout[0].length;
  const width = (rows + cols) * HALF_W + 16;
  const height = (rows + cols) * HALF_H + DEPTH + 16;
  const originX = rows * HALF_W + 8;

  const tiles = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = originX + (col - row) * HALF_W;
      const y = 8 + (col + row) * HALF_H;
      const fill = FILL[ZONE_TOKEN[layout[row][col]]];
      const lift = (row * 7 + col * 3) % 3 === 0 ? 4 : 0;
      tiles.push(
        <g key={`${row}-${col}`} transform={`translate(0 ${-lift})`}>
          <path
            d={`M${x} ${y + 2 * HALF_H} L${x + HALF_W} ${y + HALF_H} V${y + HALF_H + DEPTH + lift} L${x} ${y + 2 * HALF_H + DEPTH + lift} Z`}
            className={`${fill} stroke-bg`}
          />
          <path
            d={`M${x} ${y + 2 * HALF_H} L${x - HALF_W} ${y + HALF_H} V${y + HALF_H + DEPTH + lift} L${x} ${y + 2 * HALF_H + DEPTH + lift} Z`}
            className={`${fill} stroke-bg`}
          />
          <path
            d={`M${x} ${y + 2 * HALF_H} L${x + HALF_W} ${y + HALF_H} V${y + HALF_H + DEPTH + lift} L${x} ${y + 2 * HALF_H + DEPTH + lift} Z`}
            className="fill-black/30"
          />
          <path
            d={`M${x} ${y + 2 * HALF_H} L${x - HALF_W} ${y + HALF_H} V${y + HALF_H + DEPTH + lift} L${x} ${y + 2 * HALF_H + DEPTH + lift} Z`}
            className="fill-black/15"
          />
          <path
            d={`M${x} ${y} L${x + HALF_W} ${y + HALF_H} L${x} ${y + 2 * HALF_H} L${x - HALF_W} ${y + HALF_H} Z`}
            className={`${fill} stroke-bg`}
            strokeWidth={1.5}
          />
        </g>,
      );
    }
  }
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
    >
      {tiles}
    </svg>
  );
}
