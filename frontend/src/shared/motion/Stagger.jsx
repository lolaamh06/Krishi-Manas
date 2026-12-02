import { motion } from 'framer-motion';
import { Children } from 'react';
import { useReducedMotion } from './useReducedMotion.js';
import { fadeUpVariants } from './variants.js';

/** Reveals children one after another, 40 ms apart. Children past the eighth appear with the eighth. */
export function Stagger({ children, className, itemClassName }) {
  const reduced = useReducedMotion();
  const variants = fadeUpVariants(reduced);
  return (
    <motion.div className={className} initial="hidden" animate="visible">
      {Children.toArray(children).map((child, index) => (
        <motion.div
          key={child.key ?? index}
          className={itemClassName}
          variants={variants}
          custom={index}
        >
          {child}
        </motion.div>
      ))}
    </motion.div>
  );
}
