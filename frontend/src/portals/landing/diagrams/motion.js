import { easing, seconds, useReducedMotion } from '../../../shared/motion/index.js';

/**
 * Helpers for the diagrams. `state` is 'on' once a diagram is active and always 'on' under reduced motion,
 * so reduced-motion readers see the finished drawing. `at` builds a transition with a delay in milliseconds.
 */
export function useDiagram(active) {
  const reduced = useReducedMotion();
  const on = active || reduced;
  return {
    reduced,
    initial: reduced ? 'on' : 'off',
    animate: on ? 'on' : 'off',
    at: (delayMs = 0, durationMs = 420) =>
      reduced
        ? { duration: 0 }
        : { duration: seconds(durationMs), delay: seconds(delayMs), ease: easing.out },
  };
}

export const draw = (transition) => ({ off: { pathLength: 0 }, on: { pathLength: 1, transition } });
export const fade = (transition) => ({ off: { opacity: 0 }, on: { opacity: 1, transition } });
