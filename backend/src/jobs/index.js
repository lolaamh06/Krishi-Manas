import { runEscalation } from '../modules/cases/service.js';

/**
 * Starts the escalation job: a plain interval (no extra dependency) that runs every minute.
 * It is exported as a function so tests can call `runEscalation` directly with an injected clock.
 * @returns {() => void} stop function
 */
export function startJobs(ctx, { intervalMs = 60_000 } = {}) {
  const timer = setInterval(() => {
    try {
      runEscalation(ctx);
    } catch (error) {
      console.error('Escalation job failed:', error.message);
    }
  }, intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}
