import { randomBytes, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { HttpError, forbidden, unauthorized } from '../lib/http.js';

export const SESSION_COOKIE = 'km_session';
export const CSRF_COOKIE = 'km_csrf';
export const CSRF_HEADER = 'x-csrf-token';
const SESSION_HOURS = 8;
const RENEW_BELOW_HOURS = 4;

function cookieOptions(ctx, { httpOnly }) {
  return {
    httpOnly,
    sameSite: 'lax',
    secure: ctx.config.cookieSecure,
    path: '/',
    maxAge: SESSION_HOURS * 3_600_000,
  };
}

export function issueSession(ctx, res, user) {
  const token = jwt.sign({ sub: user.id, role: user.role }, ctx.config.jwtSecret, {
    expiresIn: `${SESSION_HOURS}h`,
  });
  res.cookie(SESSION_COOKIE, token, cookieOptions(ctx, { httpOnly: true }));
}

export function issueCsrf(ctx, res) {
  const token = randomBytes(24).toString('hex');
  res.cookie(CSRF_COOKIE, token, cookieOptions(ctx, { httpOnly: false }));
  return token;
}

/**
 * Reads the session cookie and loads the user. The role always comes from the database, never from the token.
 * The session slides: a token past half its life is replaced.
 */
export function sessionMiddleware(ctx) {
  const find = ctx.db.prepare(
    `SELECT u.id, u.role, u.name, u.status, u.preferred_lang, c.must_change
     FROM users u JOIN credentials c ON c.user_id = u.id WHERE u.id = ?`,
  );
  return (req, res, next) => {
    req.user = null;
    const token = req.cookies?.[SESSION_COOKIE];
    if (token) {
      try {
        const payload = jwt.verify(token, ctx.config.jwtSecret);
        const user = find.get(payload.sub);
        if (user && user.status === 'active') {
          req.user = user;
          const hoursLeft = (payload.exp * 1000 - Date.now()) / 3_600_000;
          if (hoursLeft < RENEW_BELOW_HOURS) issueSession(ctx, res, user);
        }
      } catch {
        // An invalid or expired token is the same as no token.
      }
    }
    next();
  };
}

/** Double-submit CSRF: the header must equal the readable cookie. Applied to every state-changing request. */
export function csrfMiddleware(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const cookie = req.cookies?.[CSRF_COOKIE];
  const header = req.get(CSRF_HEADER);
  const valid =
    cookie &&
    header &&
    cookie.length === header.length &&
    timingSafeEqual(Buffer.from(cookie), Buffer.from(header));
  if (!valid) return next(new HttpError(403, 'csrf_invalid', 'Missing or invalid CSRF token'));
  return next();
}

const ALWAYS_ALLOWED_WHEN_MUST_CHANGE = new Set([
  '/api/auth/me',
  '/api/auth/logout',
  '/api/auth/change-pin',
  '/api/auth/change-password',
]);

/** Sign-in plus one of the given roles. A farmer with a temporary PIN may only change it. */
export function requireRoles(roles) {
  return (req, res, next) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden());
    if (req.user.must_change && !ALWAYS_ALLOWED_WHEN_MUST_CHANGE.has(req.path.replace(/\/$/, ''))) {
      return next(new HttpError(403, 'must_change_credentials', 'Please set a new PIN first'));
    }
    return next();
  };
}
