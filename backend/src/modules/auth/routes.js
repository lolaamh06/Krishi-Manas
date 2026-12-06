import { rateLimit } from 'express-rate-limit';
import { HttpError, idParam, route } from '../../lib/http.js';
import { issueCsrf, issueSession, SESSION_COOKIE } from '../../middleware/auth.js';
import {
  changePasswordSchema,
  changePinSchema,
  loginSchema,
  registerFarmerSchema,
  registerMitraSchema,
  resetPinSchema,
} from './schema.js';
import {
  changePassword,
  changePin,
  describeSelf,
  login,
  registerFarmer,
  registerMitra,
  resetFarmerPin,
} from './service.js';
import { mitraSummary } from '../farmers/service.js';

const ALL_ROLES = ['farmer', 'mitra', 'admin'];

function startSession(ctx, res, user) {
  issueSession(ctx, res, user);
  return issueCsrf(ctx, res);
}

export function authRoutes(ctx) {
  const loginLimiter = rateLimit({
    windowMs: 15 * 60_000,
    limit: ctx.config.loginLimit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) =>
      res.status(429).json({
        error: { code: 'too_many_attempts', message: 'Too many attempts. Please try again later.' },
      }),
  });

  return [
    route({
      method: 'get',
      path: '/api/auth/csrf',
      roles: 'public',
      handler: (req, res) => res.json({ csrfToken: issueCsrf(req.ctx, res) }),
    }),
    route({
      method: 'post',
      path: '/api/auth/register/farmer',
      roles: 'public',
      body: registerFarmerSchema,
      handler: (req, res) => {
        const created = registerFarmer(req.ctx, req.body);
        const user = { id: created.id, role: 'farmer' };
        const csrfToken = startSession(req.ctx, res, user);
        const mitra = mitraSummary(req.ctx, created.id);
        res.status(201).json({
          user: { id: created.id, role: 'farmer', name: req.body.name },
          mitra,
          csrfToken,
          onboardingIncomplete: true,
        });
      },
    }),
    route({
      method: 'post',
      path: '/api/auth/register/mitra',
      roles: 'public',
      body: registerMitraSchema,
      handler: (req, res) => {
        registerMitra(req.ctx, req.body);
        res
          .status(201)
          .json({ status: 'pending', message: 'Your application is waiting for approval' });
      },
    }),
    route({
      method: 'post',
      path: '/api/auth/login',
      roles: 'public',
      middleware: [loginLimiter],
      body: loginSchema,
      handler: (req, res) => {
        const account = login(req.ctx, req.body.identifier, req.body.secret);
        const csrfToken = startSession(req.ctx, res, account);
        res.json({
          user: describeSelf(req.ctx, { ...account }),
          csrfToken,
        });
      },
    }),
    route({
      method: 'post',
      path: '/api/auth/logout',
      roles: ALL_ROLES,
      handler: (req, res) => {
        res.clearCookie(SESSION_COOKIE, { path: '/' });
        res.status(204).end();
      },
    }),
    route({
      method: 'get',
      path: '/api/auth/me',
      roles: ALL_ROLES,
      handler: (req, res) => res.json({ user: describeSelf(req.ctx, req.user) }),
    }),
    route({
      method: 'post',
      path: '/api/auth/change-pin',
      roles: ['farmer'],
      body: changePinSchema,
      handler: (req, res) => {
        changePin(req.ctx, req.user, req.body);
        res.status(204).end();
      },
    }),
    route({
      method: 'post',
      path: '/api/auth/change-password',
      roles: ['mitra', 'admin'],
      body: changePasswordSchema,
      handler: (req, res) => {
        changePassword(req.ctx, req.user, req.body);
        res.status(204).end();
      },
    }),
    route({
      method: 'post',
      path: '/api/admin/farmers/:id/reset-pin',
      roles: ['admin'],
      body: resetPinSchema,
      handler: (req, res) => {
        resetFarmerPin(req.ctx, req.user.id, idParam(req), req.body.temporaryPin);
        res.status(204).end();
      },
    }),
  ];
}

export { HttpError };
