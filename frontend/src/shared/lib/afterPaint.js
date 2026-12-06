/**
 * Runs `callback` once the page has loaded and the browser is idle, so heavy work never competes with first paint.
 * @param {() => void} callback
 * @returns {() => void} cancel
 */
export function afterPaint(callback) {
  let cancelled = false;
  const run = () => {
    if (cancelled) return;
    if ('requestIdleCallback' in window) window.requestIdleCallback(callback, { timeout: 2000 });
    else window.setTimeout(callback, 600);
  };
  if (document.readyState === 'complete') run();
  else window.addEventListener('load', run, { once: true });
  return () => {
    cancelled = true;
    window.removeEventListener('load', run);
  };
}
