/** Tooltip body for Recharts. Every row has a colour swatch and its name, so colour is never the only cue. */
export function ChartTooltip({ active, payload, label, format = (value) => value, unit }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-ctl border border-line bg-surface px-3 py-2 text-body-sm shadow-pop">
      {label != null && label !== '' ? (
        <p className="mb-1 font-semibold text-ink">{label}</p>
      ) : null}
      <ul className="flex flex-col gap-1">
        {payload.map((row) => (
          <li key={row.dataKey ?? row.name} className="flex items-center gap-2 text-ink">
            <span
              aria-hidden="true"
              className="h-3 w-3 shrink-0 rounded-[3px]"
              style={{ background: row.color ?? row.payload?.fill ?? row.fill }}
            />
            <span className="text-muted">{row.name}</span>
            <span className="ms-auto ps-3 font-mono font-medium">
              {format(row.value)}
              {unit ? ` ${unit}` : ''}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
