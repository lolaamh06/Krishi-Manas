const frame = 'h-auto w-full max-w-xs';

/** Phone with a gauge, a check-in button and a call button. An illustration, not a screenshot. */
export function FarmerPreview() {
  return (
    <svg viewBox="0 0 240 160" className={frame} aria-hidden="true" focusable="false">
      <rect
        x="82"
        y="6"
        width="76"
        height="148"
        rx="12"
        className="fill-surface stroke-line-strong"
        strokeWidth={2}
      />
      <path d="M98 70 A22 22 0 0 1 142 70" fill="none" className="stroke-ok" strokeWidth={7} />
      <path d="M130 52 A22 22 0 0 1 142 70" fill="none" className="stroke-warn" strokeWidth={7} />
      <line
        x1="120"
        y1="70"
        x2="128"
        y2="55"
        className="stroke-ink"
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <rect x="94" y="84" width="52" height="8" rx="4" className="fill-ink/10" />
      <rect x="94" y="100" width="52" height="16" rx="8" className="fill-accent" />
      <rect
        x="94"
        y="122"
        width="52"
        height="16"
        rx="8"
        className="fill-surface stroke-line-strong"
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** A list of farmers with zone marks and an alert on top. */
export function MitraPreview() {
  const rows = [
    { y: 44, mark: <circle cx="62" cy="52" r="5" className="fill-crit" /> },
    { y: 72, mark: <rect x="57" y="82" width="10" height="10" className="fill-warn" /> },
    { y: 100, mark: <path d="M62 106 l6 10 h-12 Z" className="fill-ok" /> },
    { y: 128, mark: <path d="M62 134 l6 10 h-12 Z" className="fill-ok" /> },
  ];
  return (
    <svg viewBox="0 0 240 160" className={frame} aria-hidden="true" focusable="false">
      <rect
        x="30"
        y="6"
        width="180"
        height="148"
        rx="12"
        className="fill-surface stroke-line-strong"
        strokeWidth={2}
      />
      <rect
        x="42"
        y="16"
        width="156"
        height="20"
        rx="6"
        className="fill-crit/15 stroke-crit"
        strokeWidth={1.5}
      />
      <circle cx="54" cy="26" r="4" className="fill-crit" />
      <rect x="64" y="23" width="70" height="6" rx="3" className="fill-ink/30" />
      {rows.map((row) => (
        <g key={row.y}>
          <rect x="42" y={row.y} width="156" height="22" rx="6" className="fill-ink/5" />
          {row.mark}
          <rect x="80" y={row.y + 8} width="64" height="6" rx="3" className="fill-ink/25" />
          <rect x="160" y={row.y + 8} width="28" height="6" rx="3" className="fill-ink/15" />
        </g>
      ))}
    </svg>
  );
}

/** A dashboard with tiles, a line chart and a map of dots. */
export function AdminPreview() {
  return (
    <svg viewBox="0 0 240 160" className={frame} aria-hidden="true" focusable="false">
      <rect
        x="10"
        y="6"
        width="220"
        height="148"
        rx="12"
        className="fill-surface stroke-line-strong"
        strokeWidth={2}
      />
      {[22, 86, 150].map((x) => (
        <g key={x}>
          <rect x={x} y="18" width="58" height="26" rx="6" className="fill-ink/5" />
          <rect x={x + 8} y="26" width="22" height="6" rx="3" className="fill-ink/30" />
          <rect x={x + 8} y="35" width="34" height="4" rx="2" className="fill-ink/15" />
        </g>
      ))}
      <rect x="22" y="54" width="120" height="88" rx="6" className="fill-ink/5" />
      <path
        d="M32 126 L58 104 L84 112 L110 82 L132 90"
        fill="none"
        className="stroke-accent"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="150" y="54" width="58" height="88" rx="6" className="fill-ink/5" />
      <circle cx="164" cy="76" r="5" className="fill-ok" />
      <circle cx="188" cy="92" r="7" className="fill-crit/70" />
      <circle cx="170" cy="112" r="5" className="fill-warn" />
      <circle cx="194" cy="126" r="4" className="fill-ok" />
    </svg>
  );
}
