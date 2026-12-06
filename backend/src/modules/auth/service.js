import bcrypt from 'bcryptjs';
import { audit } from '../../lib/audit.js';
import { HttpError, badRequest, conflict } from '../../lib/http.js';
import { addMinutes } from '../../lib/time.js';
import { assignFarmer } from '../mitras/assignment.js';
import { notifyAdmins } from '../notifications/service.js';

export const MAX_FAILED = 5;
export const LOCK_MINUTES = 15;
const IDENTIFIER_LIMIT = 10;
const WINDOW_MINUTES = 15;

// A real hash to compare against when the account does not exist, so both paths cost the same.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-secret', 10);
const hash = (ctx, secret) => bcrypt.hashSync(secret, ctx.config.bcryptRounds);

export function normalizeIdentifier(identifier) {
  const trimmed = identifier.trim();
  return /^\d+$/.test(trimmed) ? trimmed : trimmed.toLowerCase();
}

const tooMany = () =>
  new HttpError(429, 'too_many_attempts', 'Too many attempts. Please try again later.');
const invalid = () => new HttpError(401, 'invalid_credentials', 'Invalid credentials');

function createUser(ctx, { role, status, name, lang, kind, identifier, secret, mustChange = 0 }) {
  const id = ctx.db
    .prepare(
      'INSERT INTO users (role, status, name, preferred_lang, created_at) VALUES (?, ?, ?, ?, ?)',
    )
    .run(role, status, name, lang, ctx.now()).lastInsertRowid;
  ctx.db
    .prepare(
      'INSERT INTO credentials (user_id, kind, identifier, secret_hash, must_change) VALUES (?, ?, ?, ?, ?)',
    )
    .run(id, kind, identifier, secret.startsWith('$2') ? secret : hash(ctx, secret), mustChange);
  return Number(id);
}

export { createUser };

function identifierTaken(ctx, identifier) {
  return Boolean(ctx.db.prepare('SELECT 1 FROM credentials WHERE identifier = ?').get(identifier));
}

function talukExists(ctx, talukId) {
  const found = ctx.db.prepare('SELECT 1 FROM taluks WHERE id = ?').get(talukId);
  if (!found) throw badRequest('Unknown taluk');
}

export function registerFarmer(ctx, input) {
  talukExists(ctx, input.talukId);
  if (identifierTaken(ctx, input.phone)) {
    throw conflict('phone_taken', 'This phone number is already registered');
  }
  const taluk = ctx.db.prepare('SELECT lat, lng FROM taluks WHERE id = ?').get(input.talukId);
  const round = (n) => Math.round(n * 100) / 100;
  const lat = input.location ? round(input.location.lat) : taluk.lat;
  const lng = input.location ? round(input.location.lng) : taluk.lng;
  return ctx.db.transaction(() => {
    const id = createUser(ctx, {
      role: 'farmer',
      status: 'active',
      name: input.name,
      lang: input.preferredLang,
      kind: 'phone',
      identifier: input.phone,
      secret: input.pin,
    });
    ctx.db
      .prepare(
        `INSERT INTO farmers (user_id, phone, taluk_id, village, land_acres, lat, lng) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(id, input.phone, input.talukId, input.village, input.landAcres, lat, lng);
    const consent = ctx.db.prepare(
      'INSERT INTO consents (user_id, kind, granted_at) VALUES (?, ?, ?)',
    );
    consent.run(id, 'data_use', ctx.now());
    consent.run(id, 'mitra_contact', ctx.now());
    const assignment = assignFarmer(ctx, id, 'registration');
    audit(ctx, id, 'farmer.registered', 'user', id);
    return { id, role: 'farmer', assignment };
  })();
}

export function registerMitra(ctx, input) {
  talukExists(ctx, input.talukId);
  const email = normalizeIdentifier(input.email);
  if (identifierTaken(ctx, email))
    throw conflict('email_taken', 'This email is already registered');
  return ctx.db.transaction(() => {
    const id = createUser(ctx, {
      role: 'mitra',
      status: 'pending',
      name: input.name,
      lang: 'en',
      kind: 'email',
      identifier: email,
      secret: input.password,
    });
    ctx.db
      .prepare('INSERT INTO mitras (user_id, taluk_id, phone) VALUES (?, ?, ?)')
      .run(id, input.talukId, input.phone ?? null);
    notifyAdmins(ctx, {
      kind: 'mitra_application',
      title: 'New Mitra application',
      body: `${input.name} applied to be a Mitra and is waiting for approval.`,
    });
    audit(ctx, id, 'mitra.applied', 'user', id);
    return { id, role: 'mitra' };
  })();
}

function recentFailures(ctx, identifier) {
  return ctx.db
    .prepare('SELECT COUNT(*) FROM login_attempts WHERE identifier = ? AND ok = 0 AND at > ?')
    .pluck()
    .get(identifier, addMinutes(ctx.now(), -WINDOW_MINUTES));
}

function recentAttempts(ctx, identifier) {
  return ctx.db
    .prepare('SELECT COUNT(*) FROM login_attempts WHERE identifier = ? AND at > ?')
    .pluck()
    .get(identifier, addMinutes(ctx.now(), -WINDOW_MINUTES));
}

/**
 * Checks credentials. The same error and the same limits apply whether or not the account exists.
 * @returns the signed-in user row
 */
export function login(ctx, rawIdentifier, secret) {
  const identifier = normalizeIdentifier(rawIdentifier);
  const record = (ok) =>
    ctx.db
      .prepare('INSERT INTO login_attempts (identifier, at, ok) VALUES (?, ?, ?)')
      .run(identifier, ctx.now(), ok ? 1 : 0);
  if (
    recentAttempts(ctx, identifier) >= IDENTIFIER_LIMIT ||
    recentFailures(ctx, identifier) >= MAX_FAILED
  ) {
    record(false);
    throw tooMany();
  }
  const account = ctx.db
    .prepare(
      `SELECT u.id, u.role, u.name, u.status, u.preferred_lang, c.secret_hash, c.must_change, c.locked_until
       FROM credentials c JOIN users u ON u.id = c.user_id WHERE c.identifier = ?`,
    )
    .get(identifier);
  if (account?.locked_until && account.locked_until > ctx.now()) {
    record(false);
    throw tooMany();
  }
  const good = bcrypt.compareSync(secret, account?.secret_hash ?? DUMMY_HASH);
  if (!account || !good) {
    record(false);
    if (account) {
      const failed = ctx.db
        .prepare(
          'UPDATE credentials SET failed_attempts = failed_attempts + 1 WHERE user_id = ? RETURNING failed_attempts',
        )
        .pluck()
        .get(account.id);
      if (failed >= MAX_FAILED) {
        ctx.db
          .prepare('UPDATE credentials SET locked_until = ?, failed_attempts = 0 WHERE user_id = ?')
          .run(addMinutes(ctx.now(), LOCK_MINUTES), account.id);
      }
    }
    throw invalid();
  }
  if (account.status === 'pending') {
    throw new HttpError(403, 'account_pending', 'Your application is waiting for approval');
  }
  if (account.status !== 'active')
    throw new HttpError(403, 'account_unavailable', 'This account cannot sign in');
  record(true);
  ctx.db
    .prepare('UPDATE credentials SET failed_attempts = 0, locked_until = NULL WHERE user_id = ?')
    .run(account.id);
  ctx.db.prepare('DELETE FROM login_attempts WHERE identifier = ? AND ok = 0').run(identifier);
  return account;
}

function changeSecret(ctx, user, current, next, label) {
  const row = ctx.db.prepare('SELECT secret_hash FROM credentials WHERE user_id = ?').get(user.id);
  if (!bcrypt.compareSync(current, row.secret_hash)) {
    throw new HttpError(400, 'invalid_current_secret', `The current ${label} is not correct`);
  }
  ctx.db
    .prepare('UPDATE credentials SET secret_hash = ?, must_change = 0 WHERE user_id = ?')
    .run(hash(ctx, next), user.id);
  audit(ctx, user.id, `${label}.changed`, 'user', user.id);
}

export function changePin(ctx, user, { currentPin, newPin }) {
  if (user.role !== 'farmer') throw new HttpError(403, 'forbidden', 'Only farmers use a PIN');
  changeSecret(ctx, user, currentPin, newPin, 'pin');
}

export function changePassword(ctx, user, { currentPassword, newPassword }) {
  if (user.role === 'farmer') throw new HttpError(403, 'forbidden', 'Farmers use a PIN');
  changeSecret(ctx, user, currentPassword, newPassword, 'password');
}

export function resetFarmerPin(ctx, adminId, farmerId, temporaryPin) {
  const farmer = ctx.db
    .prepare("SELECT 1 FROM users WHERE id = ? AND role = 'farmer'")
    .get(farmerId);
  if (!farmer) throw new HttpError(404, 'not_found', 'Resource not found');
  ctx.db
    .prepare(
      'UPDATE credentials SET secret_hash = ?, must_change = 1, failed_attempts = 0, locked_until = NULL WHERE user_id = ?',
    )
    .run(hash(ctx, temporaryPin), farmerId);
  audit(ctx, adminId, 'pin.reset', 'user', farmerId);
}

export function describeSelf(ctx, user) {
  const base = {
    id: user.id,
    role: user.role,
    name: user.name,
    preferredLang: user.preferred_lang,
    mustChangeCredentials: Boolean(user.must_change),
  };
  if (user.role === 'farmer') {
    const row = ctx.db
      .prepare('SELECT onboarding_complete FROM farmers WHERE user_id = ?')
      .get(user.id);
    return { ...base, onboardingIncomplete: !row.onboarding_complete };
  }
  if (user.role === 'mitra') {
    const row = ctx.db.prepare('SELECT approval FROM mitras WHERE user_id = ?').get(user.id);
    return { ...base, approval: row.approval };
  }
  return base;
}
