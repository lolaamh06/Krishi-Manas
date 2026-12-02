import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { resolveDataDir } from './data-dir.js';

dotenv.config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)), quiet: true });

function positiveInteger(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer, got "${raw}"`);
  }
  return value;
}

function boolean(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  if (raw !== 'true' && raw !== 'false') {
    throw new Error(`${name} must be "true" or "false", got "${raw}"`);
  }
  return raw === 'true';
}

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = process.env.JWT_SECRET || 'change-me';

if (nodeEnv === 'production' && jwtSecret === 'change-me') {
  throw new Error('JWT_SECRET must be set to a real secret in production');
}

export const env = Object.freeze({
  nodeEnv,
  port: positiveInteger('PORT', 4000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  jwtSecret,
  cookieSecure: boolean('COOKIE_SECURE', false),
  dataDir: resolveDataDir(),
  escalationWindowMinutes: positiveInteger('ESCALATION_WINDOW_MINUTES', 15),
  sosEscalationWindowMinutes: positiveInteger('SOS_ESCALATION_WINDOW_MINUTES', 10),
  contactWindowMinutes: positiveInteger('CONTACT_WINDOW_MINUTES', 120),
});
