import { durationMs, easing, seconds, slidePx, stagger } from './tokens.js';

const reducedTransition = { duration: seconds(durationMs.instant) };
const motionTransition = { duration: seconds(durationMs.base), ease: easing.out };

/** Fade up by 8 px. With reduced motion: opacity only, at the instant duration. */
export function fadeUpVariants(reduced) {
  return {
    hidden: reduced ? { opacity: 0 } : { opacity: 0, y: slidePx },
    visible: (index = 0) => ({
      opacity: 1,
      ...(reduced ? {} : { y: 0 }),
      transition: reduced
        ? reducedTransition
        : {
            ...motionTransition,
            delay: seconds(Math.min(index, stagger.maxChildren - 1) * stagger.stepMs),
          },
    }),
  };
}

export const pageVariants = fadeUpVariants;
