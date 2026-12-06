import { EventEmitter } from 'node:events';
import { systemClock } from './time.js';

/** Escalation windows and the helpline text. Settings in the database override these. */
export const DEFAULT_SETTINGS = Object.freeze({
  'escalation.ackMinutes': 15,
  'escalation.sosAckMinutes': 10,
  'escalation.maxReminders': 3,
  'escalation.contactWindowMinutes': 120,
  helpline: {
    name: 'Tele-MANAS',
    number: '14416',
    todoVerify: true,
  },
  'dpi.weights': null,
  'dpi.zones': null,
});

/**
 * The dependencies every service receives: database, clock, event bus and configuration.
 * @param {{db: import('better-sqlite3').Database, clock?: {now(): Date}, config?: object}} options
 */
export function createContext({ db, clock = systemClock, config = {} }) {
  const merged = {
    jwtSecret: 'test-secret-not-for-production',
    cookieSecure: false,
    bcryptRounds: 10,
    uploadsDir: null,
    loginLimit: 10,
    identifierLimit: 10,
    heartbeatMs: 25_000,
    ...config,
  };
  const ctx = {
    db,
    clock,
    config: merged,
    bus: new EventEmitter(),
    now: () => clock.now().toISOString(),
  };
  ctx.bus.setMaxListeners(0);
  return ctx;
}
