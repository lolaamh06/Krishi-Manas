import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOKENS_PATH = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../frontend/src/styles/tokens.css',
);
const TEXT = 4.5;
const UI = 3;
const SURFACES = ['bg', 'surface'];
const ZONE_FILLS = ['ok', 'warn', 'crit', 'info'];
const tint = (fill, over = 'surface', a = 0.15) => ({ mix: fill, over, a });

/** @typedef {{fg: string, bg: string | {mix: string, over: string, a: number}, min: number, kind: string, themes?: string[], portal?: boolean}} Pair */

/** The single list of colour pairs that must pass. Names are tokens; accent names resolve per portal. @type {Pair[]} */
export const pairs = [
  ...SURFACES.flatMap((bg) =>
    [
      'ink',
      'muted',
      'ok-text',
      'warn-text',
      'crit-text',
      'info-text',
      'marigold-text',
      'blue-text',
      'teal-text',
    ].map((fg) => ({ fg, bg, min: TEXT, kind: 'text' })),
  ),
  ...['ok', 'warn', 'crit', 'info'].map((z) => ({
    fg: `${z}-text`,
    bg: tint(z),
    min: TEXT,
    kind: 'text (chip tint)',
  })),
  ...SURFACES.map((over) => ({
    fg: 'accent-text',
    bg: tint('accent', over, 0.1),
    min: TEXT,
    kind: 'text (active nav tint)',
    portal: true,
  })),
  { fg: 'on-warn-chip', bg: 'warn-chip', min: TEXT, kind: 'text (warn chip)' },
  { fg: 'on-fill', bg: 'crit', min: TEXT, kind: 'on-fill' },
  { fg: 'on-fill', bg: 'info', min: TEXT, kind: 'on-fill' },
  ...['ok', 'warn'].map((bg) => ({
    fg: 'on-fill',
    bg,
    min: TEXT,
    kind: 'on-fill',
    themes: ['dark'],
  })),
  ...SURFACES.flatMap((bg) => [
    ...ZONE_FILLS.map((fg) => ({ fg, bg, min: UI, kind: 'non-text' })),
    { fg: 'warn-text', bg, min: UI, kind: 'non-text (warn chip border)' },
    { fg: 'line-strong', bg, min: UI, kind: 'non-text' },
    { fg: 'accent', bg, min: UI, kind: 'non-text (focus)', portal: true },
    { fg: 'accent-text', bg, min: TEXT, kind: 'text', portal: true },
  ]),
  { fg: 'on-accent', bg: 'accent', min: TEXT, kind: 'on-accent', portal: true },
];

const toRgb = (value) => value.trim().split(/\s+/).map(Number);

function declarations(body) {
  const out = {};
  for (const [, name, value] of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) out[name] = value.trim();
  return out;
}

/** Parse tokens.css into per-theme colour maps and per-portal accent mappings. */
export function parseTokens(css) {
  const themes = { light: {}, dark: {} };
  const portals = {};
  for (const [, selector, body] of css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const decl = declarations(body);
    const colours = Object.fromEntries(
      Object.entries(decl)
        .filter(([name]) => name.startsWith('color-') && !/^var\(/.test(decl[name]))
        .map(([name, value]) => [name.slice(6), toRgb(value)]),
    );
    if (selector.includes("data-theme='dark'")) Object.assign(themes.dark, colours);
    else if (selector.trim().startsWith(':root') && Object.keys(colours).length)
      Object.assign(themes.light, colours);
    for (const [, portal] of selector.matchAll(/data-portal='(\w+)'/g)) {
      const resolve = (key) => /var\(--color-([\w-]+)\)/.exec(decl[key])?.[1];
      portals[portal] = {
        accent: resolve('accent'),
        'accent-text': resolve('accent-text'),
        'on-accent': resolve('on-accent'),
      };
    }
  }
  return { themes, portals };
}

const channel = (v) => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);

/** WCAG contrast ratio between two RGB triples. */
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const mix = (top, under, a) => top.map((v, i) => Math.round(v * a + under[i] * (1 - a)));

/** Evaluate every pair for both themes (and each portal for accent pairs). */
export function evaluate(css = readFileSync(TOKENS_PATH, 'utf8')) {
  const { themes, portals } = parseTokens(css);
  const rows = [];
  for (const [theme, colours] of Object.entries(themes)) {
    for (const pair of pairs) {
      if (pair.themes && !pair.themes.includes(theme)) continue;
      for (const portal of pair.portal ? Object.keys(portals) : [null]) {
        const lookup = (name) =>
          colours[portal && portals[portal][name] ? portals[portal][name] : name];
        const fg = lookup(pair.fg);
        const bg =
          typeof pair.bg === 'string'
            ? lookup(pair.bg)
            : mix(lookup(pair.bg.mix), lookup(pair.bg.over), pair.bg.a);
        const label =
          typeof pair.bg === 'string'
            ? pair.bg
            : `${pair.bg.mix}@${pair.bg.a * 100}%/${pair.bg.over}`;
        const ratio = contrast(fg, bg);
        rows.push({
          theme,
          portal: portal ?? '-',
          pair: `${pair.fg} on ${label}`,
          kind: pair.kind,
          ratio: Number(ratio.toFixed(2)),
          min: pair.min,
          pass: ratio >= pair.min,
        });
      }
    }
  }
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = evaluate();
  console.table(rows.map(({ pass, ...row }) => ({ ...row, result: pass ? 'PASS' : 'FAIL' })));
  const failed = rows.filter((row) => !row.pass);
  console.log(`${rows.length - failed.length}/${rows.length} pairs pass`);
  process.exit(failed.length ? 1 : 0);
}
