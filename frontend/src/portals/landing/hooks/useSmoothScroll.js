import { useEffect } from 'react';
import { afterPaint } from '../../../shared/lib/afterPaint.js';
import { useReducedMotion } from '../../../shared/motion/index.js';

const HEADER_OFFSET = -72;

/**
 * Smooth scrolling with Lenis, on the landing only. Loaded after first paint and switched off under reduced motion.
 * Without it, anchor links still work through the browser and the `scroll-mt` on each section.
 */
export function useSmoothScroll() {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return undefined;
    let lenis;
    let cancelled = false;
    const cancelPaint = afterPaint(async () => {
      try {
        const [{ default: Lenis }] = await Promise.all([
          import('lenis'),
          import('lenis/dist/lenis.css'),
        ]);
        if (cancelled) return;
        lenis = new Lenis({ autoRaf: true, anchors: { offset: HEADER_OFFSET } });
      } catch {
        /* the page scrolls natively if Lenis cannot load */
      }
    });
    return () => {
      cancelled = true;
      cancelPaint();
      lenis?.destroy();
    };
  }, [reduced]);
}
