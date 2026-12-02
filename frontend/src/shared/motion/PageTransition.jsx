import { motion } from 'framer-motion';
import { useReducedMotion } from './useReducedMotion.js';
import { pageVariants } from './variants.js';

/** Wraps a page. 240 ms fade and 8 px slide. Key it by route so it replays on navigation. */
export function PageTransition({ children, className }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial="hidden"
      animate="visible"
      variants={pageVariants(reduced)}
    >
      {children}
    </motion.div>
  );
}
