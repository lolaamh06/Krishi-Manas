import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createDatabase } from '../src/db/index.js';
import { createContext } from '../src/lib/context.js';
import { createManualClock } from '../src/lib/time.js';
import { createUser } from '../src/modules/auth/service.js';

export const START = '2026-06-01T09:00:00.000Z';

/** A fresh in-memory app with a movable clock. */
export function makeApp(options = {}) {
  const clock = createManualClock(options.start ?? START);
  const uploadsDir = mkdtempSync(path.join(os.tmpdir(), 'km-uploads-'));
  const ctx = createContext({
    db: createDatabase(':memory:'),
    clock,
    config: { bcryptRounds: 4, loginLimit: 1000, uploadsDir, heartbeatMs: 50, ...options.config },
  });
  const app = createApp({ ctx });
  return { app, ctx, clock, cleanup: () => rmSync(uploadsDir, { recursive: true, force: true }) };
}

/** A cookie-keeping client that sends the CSRF header automatically. */
export async function client(app) {
  const agent = request.agent(app);
  let token = (await agent.get('/api/auth/csrf')).body.csrfToken;
  const send = async (method, url, body, { csrf = true } = {}) => {
    let call = agent[method](url);
    if (csrf) call = call.set('x-csrf-token', token);
    const res = await (body === undefined ? call : call.send(body));
    if (res.body?.csrfToken) token = res.body.csrfToken;
    return res;
  };
  return {
    agent,
    get: (url) => send('get', url),
    post: (url, body = {}, opts) => send('post', url, body, opts),
    put: (url, body = {}) => send('put', url, body),
    patch: (url, body = {}) => send('patch', url, body),
    delete: (url) => send('delete', url),
    login: (identifier, secret) => send('post', '/api/auth/login', { identifier, secret }),
    get token() {
      return token;
    },
  };
}

let phoneCounter = 5550000000;

export function farmerBody(talukId, overrides = {}) {
  phoneCounter += 1;
  return {
    name: `Sample Farmer ${phoneCounter}`,
    phone: String(phoneCounter),
    pin: '123456',
    talukId,
    village: 'Sample Village',
    landAcres: 3,
    preferredLang: 'en',
    consentDataUse: true,
    consentMitraContact: true,
    ...overrides,
  };
}

export const talukId = (ctx, slug) =>
  ctx.db.prepare('SELECT id FROM taluks WHERE slug = ?').pluck().get(slug);

export function addAdmin(ctx, email = 'admin@example.test', password = 'admin-password-1') {
  return createUser(ctx, {
    role: 'admin',
    status: 'active',
    name: 'Sample Admin',
    lang: 'en',
    kind: 'email',
    identifier: email,
    secret: password,
  });
}

let mitraCounter = 0;
export function addMitra(
  ctx,
  slug,
  { approved = true, onDuty = true, capacity = 25, active = true } = {},
) {
  mitraCounter += 1;
  const id = createUser(ctx, {
    role: 'mitra',
    status: approved ? 'active' : 'pending',
    name: `Sample Mitra ${mitraCounter}`,
    lang: 'en',
    kind: 'email',
    identifier: `mitra${mitraCounter}-${slug}@example.test`,
    secret: 'mitra-password-1',
  });
  ctx.db
    .prepare(
      'INSERT INTO mitras (user_id, taluk_id, phone, approval, on_duty, active, capacity) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
    .run(
      id,
      talukId(ctx, slug),
      '5559990000',
      approved ? 'approved' : 'pending',
      onDuty ? 1 : 0,
      active ? 1 : 0,
      capacity,
    );
  return { id, email: `mitra${mitraCounter}-${slug}@example.test`, password: 'mitra-password-1' };
}

export async function registerFarmer(app, ctx, slug = 'beed', overrides = {}) {
  const c = await client(app);
  const body = farmerBody(talukId(ctx, slug), overrides);
  const res = await c.post('/api/auth/register/farmer', body);
  return { c, res, body, id: res.body.user?.id };
}

export const ALL_ANSWERS_SAFE = {
  loanOverdue: 'none',
  harvest: 'good',
  landAcres: 3,
  market: 'active',
  wellbeing1: 'no',
  wellbeing2: 'no',
  wellbeing3: 'no',
  wellbeing4: 'no',
  safety: 'no',
};

export const URGENT_ANSWERS = {
  loanOverdue: 'd90_plus',
  harvest: 'failed',
  landAcres: 1,
  market: 'inactive',
  wellbeing1: 'yes',
  wellbeing2: 'yes',
  wellbeing3: 'no',
  wellbeing4: 'no',
  safety: 'no',
};

export const WATCH_ANSWERS = {
  loanOverdue: 'd31_90',
  harvest: 'partial',
  landAcres: 5,
  market: 'low',
  wellbeing1: 'no',
  wellbeing2: 'no',
  wellbeing3: 'no',
  wellbeing4: 'no',
  safety: 'no',
};

/** Registers a farmer with an assigned Mitra and returns a signed-in client plus ids. */
export async function farmerWithMitra(env, slug = 'beed') {
  const mitra = addMitra(env.ctx, slug);
  const farmer = await registerFarmer(env.app, env.ctx, slug);
  return { mitra, ...farmer };
}

export async function mitraClient(app, mitra) {
  const c = await client(app);
  await c.login(mitra.email, mitra.password);
  return c;
}

export async function adminClient(app, ctx) {
  addAdmin(ctx, `admin${Math.random().toString(36).slice(2)}@example.test`, 'admin-password-1');
  const email = ctx.db
    .prepare(
      "SELECT identifier FROM credentials WHERE kind = 'email' ORDER BY user_id DESC LIMIT 1",
    )
    .pluck()
    .get();
  const c = await client(app);
  await c.login(email, 'admin-password-1');
  return c;
}
