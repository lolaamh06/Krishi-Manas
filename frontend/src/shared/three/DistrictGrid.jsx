import clsx from 'clsx';

const TONE = { safe: 'bg-ok', watch: 'bg-warn', urgent: 'bg-crit', none: 'bg-line-strong' };

/**
 * The 2D version of the schematic district: one column per taluk, height by farmer count, colour by worst zone.
 * Used as the fallback for `District3D` and as the schematic tile grid when map tiles fail.
 */
export function DistrictGrid({ blocks, className, ...rest }) {
  const max = Math.max(...blocks.map((block) => block.farmers), 1);
  return (
    <div
      className={clsx('grid grid-cols-4 items-end gap-3', className)}
      style={{ minHeight: 240 }}
      {...rest}
    >
      {blocks.map((block) => (
        <div key={block.id} className="flex flex-col items-center gap-1">
          <div
            className={clsx('w-full rounded-ctl', TONE[block.zone] ?? TONE.none)}
            style={{ height: 16 + (block.farmers / max) * 120 }}
          />
          <span className="text-caption text-ink">{block.name}</span>
        </div>
      ))}
    </div>
  );
}
