import { chartDraw, easing, seconds, useReducedMotion } from '../motion/index.js';

/** Draw-in timing: 800 ms, 60 ms between series. Under reduced motion charts appear final, with no draw-in. */
export function useDrawIn() {
  const reduced = useReducedMotion();
  return {
    reduced,
    recharts: (index = 0) => ({
      isAnimationActive: !reduced,
      animationDuration: chartDraw.durationMs,
      animationBegin: index * chartDraw.seriesStaggerMs,
      animationEasing: 'ease-out',
    }),
    transition: (index = 0) =>
      reduced
        ? { duration: 0 }
        : {
            duration: seconds(chartDraw.durationMs),
            delay: seconds(index * chartDraw.seriesStaggerMs),
            ease: easing.out,
          },
  };
}
