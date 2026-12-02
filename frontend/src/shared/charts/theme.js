import { useEffect, useState } from 'react';

const NAMES = [
  'bg',
  'surface',
  'ink',
  'muted',
  'line',
  'line-strong',
  'ok',
  'warn',
  'crit',
  'info',
  'ok-text',
  'warn-text',
  'crit-text',
  'info-text',
];

/** Zone to colour token. The text variant is the one safe for labels. */
export const ZONE_TOKEN = Object.freeze({ safe: 'ok', watch: 'warn', urgent: 'crit' });

/**
 * Display bands for the score scale. They mirror the server's zone cut-offs for drawing only;
 * the client never computes a zone from a score.
 */
export const ZONE_BANDS = Object.freeze([
  { zone: 'safe', from: 0, to: 35 },
  { zone: 'watch', from: 35, to: 65 },
  { zone: 'urgent', from: 65, to: 100 },
]);

/** Read every chart colour from the live CSS variables, so charts follow the active theme and portal. */
export function readChartTheme(element = document.documentElement) {
  const styles = getComputedStyle(element);
  const read = (name) => styles.getPropertyValue(name).trim() || '128 128 128';
  const theme = Object.fromEntries(NAMES.map((name) => [name, read(`--color-${name}`)]));
  theme.accent = read('--accent');
  return theme;
}

/** `rgb(r g b / alpha)` for a token name from the theme object. */
export function rgb(theme, name, alpha = 1) {
  return alpha === 1 ? `rgb(${theme[name]})` : `rgb(${theme[name]} / ${alpha})`;
}

export const zoneFill = (theme, zone, alpha = 1) => rgb(theme, ZONE_TOKEN[zone], alpha);
export const zoneText = (theme, zone) => rgb(theme, `${ZONE_TOKEN[zone]}-text`);

/** Tone name (ok, warn, crit, info, accent) to a fill. */
export const toneFill = (theme, tone, alpha = 1) => rgb(theme, tone, alpha);

/** The current chart theme. Re-reads when the theme or portal attribute changes on the root element. */
export function useChartTheme() {
  const [theme, setTheme] = useState(() => readChartTheme());
  useEffect(() => {
    const update = () => setTheme(readChartTheme());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-portal'],
    });
    return () => observer.disconnect();
  }, []);
  return theme;
}
