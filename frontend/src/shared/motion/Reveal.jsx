import { motion } from 'framer-motion';
import { useReducedMotion } from './useReducedMotion.js';
import { fadeUpVariants } from './variants.js';

/** Fades up once when scrolled into view. */
export function Reveal({ children, className, index = 0 }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      custom={index}
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
      variants={fadeUpVariants(reduced)}
    >
      {children}
    </motion.div>
  );
}
