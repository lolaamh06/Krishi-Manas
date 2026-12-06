import { useEffect, useState } from 'react';

/** The current time in milliseconds, refreshed every `intervalMs`. Keeps `Date.now()` out of render. */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
