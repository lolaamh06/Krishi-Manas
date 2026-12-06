import { useSyncExternalStore } from 'react';

/** Live result of a CSS media query. False on the server and in environments without matchMedia. */
export function useMediaQuery(query) {
  const subscribe = (callback) => {
    const list = window.matchMedia?.(query);
    list?.addEventListener('change', callback);
    return () => list?.removeEventListener('change', callback);
  };
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia?.(query).matches ?? false,
    () => false,
  );
}
