import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Press-and-hold. `progress` runs 0 to 1 over `duration` ms while held; `onComplete` fires once at 1.
 * Releasing early resets. Used by SOS, which also offers a keyboard route that does not need holding.
 */
export function useHold(duration, onComplete) {
  const [progress, setProgress] = useState(0);
  const frame = useRef(0);
  const startedAt = useRef(0);
  const done = useRef(false);
  const callback = useRef(onComplete);
  useEffect(() => {
    callback.current = onComplete;
  });

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    setProgress(0);
  }, []);

  const start = useCallback(() => {
    done.current = false;
    startedAt.current = performance.now();
    const tick = (now) => {
      const next = Math.min(1, (now - startedAt.current) / duration);
      setProgress(next);
      if (next >= 1) {
        if (!done.current) {
          done.current = true;
          callback.current();
        }
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [duration]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return { progress, start, stop };
}
