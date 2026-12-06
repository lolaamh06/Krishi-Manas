import { useEffect, useState } from 'react';

/** A plot layout is rows of zone names (`safe`, `watch`, `urgent`) or `none` for an unset plot. */
export const ZONE_TOKEN = Object.freeze({
  safe: 'ok',
  watch: 'warn',
  urgent: 'crit',
  none: 'line-strong',
});

function readChannels(name) {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(`--color-${name}`)
    .trim();
  const [r, g, b] = value.split(/\s+/).map(Number);
  return [r / 255, g / 255, b / 255];
}

/** Zone colours as 0 to 1 sRGB triples, read from the live tokens and refreshed when the theme changes. */
export function useZoneColors() {
  const read = () =>
    Object.fromEntries(
      Object.entries(ZONE_TOKEN).map(([zone, token]) => [zone, readChannels(token)]),
    );
  const [colors, setColors] = useState(read);
  useEffect(() => {
    const observer = new MutationObserver(() => setColors(read()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);
  return colors;
}

/** The plot pattern for the hero. Deterministic, so the 3D scene and its 2D fallback match. */
export const HERO_LAYOUT = Object.freeze([
  ['safe', 'safe', 'watch', 'safe', 'safe', 'safe'],
  ['safe', 'watch', 'safe', 'safe', 'urgent', 'safe'],
  ['safe', 'safe', 'safe', 'watch', 'safe', 'watch'],
  ['watch', 'safe', 'safe', 'safe', 'safe', 'safe'],
  ['safe', 'safe', 'urgent', 'safe', 'watch', 'safe'],
]);

/** A small grid with every plot the same zone, for the calculator. */
export const uniformLayout = (zone) =>
  Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => zone));
