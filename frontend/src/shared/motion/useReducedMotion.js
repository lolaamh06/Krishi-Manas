import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

const query = () =>
  typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(QUERY) : null;

function subscribe(callback) {
  const list = query();
  list?.addEventListener('change', callback);
  return () => list?.removeEventListener('change', callback);
}

const snapshot = () => query()?.matches ?? false;

/** True when the user asks for reduced motion. Updates live. */
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
