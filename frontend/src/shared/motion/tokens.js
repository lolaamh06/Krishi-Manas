/** Motion tokens. Milliseconds are the source of truth; `seconds` converts for framer-motion. */
export const durationMs = Object.freeze({
  instant: 90,
  fast: 140,
  base: 240,
  slow: 420,
  hero: 800,
});

export const easing = Object.freeze({
  out: [0.22, 1, 0.36, 1],
  inOut: [0.65, 0, 0.35, 1],
});

export const easingCss = Object.freeze({
  out: 'cubic-bezier(0.22, 1, 0.36, 1)',
  inOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
});

export const spring = Object.freeze({ type: 'spring', stiffness: 320, damping: 30 });

export const stagger = Object.freeze({ stepMs: 40, maxChildren: 8 });
export const countUpMs = 900;
export const chartDraw = Object.freeze({ durationMs: 800, seriesStaggerMs: 60 });
export const shimmerMs = 1400;
export const slidePx = 8;

export const seconds = (ms) => ms / 1000;
