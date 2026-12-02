import { useEffect, useRef, useState } from 'react';
import { countUpMs } from './tokens.js';
import { useReducedMotion } from './useReducedMotion.js';

const outCubic = (t) => 1 - (1 - t) ** 3;
const defaultFormat = (n, decimals) =>
  n.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/**
 * Counts up to `value` over 900 ms. With reduced motion the final number shows at once.
 * Screen readers get the final value only.
 */
export function CountUp({ value, decimals = 0, format = defaultFormat, className }) {
  const reduced = useReducedMotion();
  const [animated, setShown] = useState(reduced ? value : 0);
  const shown = reduced ? value : animated;
  const from = useRef(reduced ? value : 0);

  useEffect(() => {
    if (reduced) {
      from.current = value;
      return undefined;
    }
    const origin = from.current;
    let start;
    const tick = (now) => {
      start ??= now;
      const t = Math.min(1, (now - start) / countUpMs);
      from.current = origin + (value - origin) * outCubic(t);
      setShown(from.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);

  return (
    <span className={className}>
      <span aria-hidden="true" data-count>
        {format(shown, decimals)}
      </span>
      <span className="sr-only">{format(value, decimals)}</span>
    </span>
  );
}
