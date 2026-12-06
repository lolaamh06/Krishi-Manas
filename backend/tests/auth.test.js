import { afterEach, describe, expect, it } from 'vitest';
import {
  addAdmin,
  addMitra,
  client,
  farmerBody,
  makeApp,
  registerFarmer,
  talukId,
} from './helpers.js';

let env;
afterEach(() => env?.cleanup());

describe('registration and login', () => {
  it('registers a farmer, assigns a Mitra and signs them in', async () => {
    env = makeApp();
    addMitra(env.ctx, 'beed');
    const { res, c } = await registerFarmer(env.app, env.ctx);
    expect(res.status).toBe(201);
    expect(res.body.mitra).toMatchObject({ taluk: 'Beed', outOfTaluk: false });
    expect(res.body.mitra.phone).toBeUndefined();
    expect(res.body.onboardingIncomplete).toBe(true);
    const me = await c.get('/api/auth/me');
    expect(me.body.user).toMatchObject({ role: 'farmer', onboardingIncomplete: true });
  });

  it('rejects duplicate phones, bad PINs, missing consent and unknown fields', async () => {
    env = makeApp();
    const first = await registerFarmer(env.app, env.ctx);
    const c = await client(env.app);
    const base = farmerBody(talukId(env.ctx, 'beed'), { phone: first.body.phone });
    expect((await c.post('/api/auth/register/farmer', base)).status).toBe(409);
    for (const bad of [
      { pin: '12345' },
      { phone: '123' },
      { consentDataUse: false },
      { aadhaar: '1' },
      { talukId: 999 },
    ]) {
      const res = await c.post(
        '/api/auth/register/farmer',
        farmerBody(talukId(env.ctx, 'beed'), bad),
      );
      expect(res.status, JSON.stringify(bad)).toBe(400);
      expect(res.body.error.code).toBe('validation_error');
    }
  });

  it('rounds a device location to two decimals and falls back to the taluk centroid', async () => {
    env = makeApp();
    const a = await registerFarmer(env.app, env.ctx, 'beed', {
      location: { lat: 18.98765, lng: 75.76543 },
    });
    const b = await registerFarmer(env.app, env.ctx, 'beed');
    const rows = env.ctx.db.prepare('SELECT lat, lng FROM farmers ORDER BY user_id').all();
    expect(rows[0]).toEqual({ lat: 18.99, lng: 75.77 });
    expect(rows[1]).toEqual({ lat: 18.99, lng: 75.76 });
    expect([a.res.status, b.res.status]).toEqual([201, 201]);
  });

  it('creates a pending Mitra who cannot sign in until approved', async () => {
    env = makeApp();
    const admin = addAdmin(env.ctx);
    const c = await client(env.app);
    const res = await c.post('/api/auth/register/mitra', {
      name: 'Sample Mitra',
      email: 'new@example.test',
      password: 'long-enough-pass',
      talukId: talukId(env.ctx, 'ashti'),
    });
    expect(res.status).toBe(201);
    const early = await c.login('new@example.test', 'long-enough-pass');
    expect(early.status).toBe(403);
    expect(early.body.error.code).toBe('account_pending');
    expect(
      env.ctx.db.prepare('SELECT COUNT(*) FROM notifications WHERE user_id = ?').pluck().get(admin),
    ).toBe(1);
    const short = await c.post('/api/auth/register/mitra', {
      name: 'X Y',
      email: 'x@example.test',
      password: 'short',
      talukId: 1,
    });
    expect(short.status).toBe(400);
  });

  it('gives the same error for a wrong PIN and an unknown account', async () => {
    env = makeApp();
    const { body } = await registerFarmer(env.app, env.ctx);
    const c = await client(env.app);
    const wrong = await c.login(body.phone, '000000');
    const unknown = await c.login('5559999999', '000000');
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('locks an account after five failures and the lock expires', async () => {
    env = makeApp();
    const { body } = await registerFarmer(env.app, env.ctx);
    const c = await client(env.app);
    for (let i = 0; i < 5; i += 1) expect((await c.login(body.phone, '000000')).status).toBe(401);
    const locked = await c.login(body.phone, body.pin);
    expect(locked.status).toBe(429);
    const unknownLocked = await (async () => {
      for (let i = 0; i < 5; i += 1) await c.login('5558888888', '000000');
      return c.login('5558888888', '000000');
    })();
    expect(unknownLocked.status).toBe(429);
    expect(unknownLocked.body).toEqual(locked.body);
    env.clock.advanceMinutes(16);
    expect((await c.login(body.phone, body.pin)).status).toBe(200);
  });

  it('applies the per-IP login rate limit', async () => {
    env = makeApp({ config: { loginLimit: 3 } });
    const c = await client(env.app);
    const statuses = [];
    for (let i = 0; i < 5; i += 1) statuses.push((await c.login(`555000000${i}`, 'x')).status);
    expect(statuses).toEqual([401, 401, 401, 429, 429]);
  });
});

describe('CSRF and sessions', () => {
  it('rejects state-changing requests without a CSRF token', async () => {
    env = makeApp();
    const { body } = await registerFarmer(env.app, env.ctx);
    const c = await client(env.app);
    const res = await c.post(
      '/api/auth/login',
      { identifier: body.phone, secret: body.pin },
      { csrf: false },
    );
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('csrf_invalid');
  });

  it('requires sign-in and clears the session on logout', async () => {
    env = makeApp();
    const { c } = await registerFarmer(env.app, env.ctx);
    expect((await c.get('/api/auth/me')).status).toBe(200);
    expect((await c.post('/api/auth/logout')).status).toBe(204);
    expect((await c.get('/api/auth/me')).status).toBe(401);
  });

  it('sets httpOnly session cookies', async () => {
    env = makeApp();
    const { res } = await registerFarmer(env.app, env.ctx);
    const [session, csrf] = res.headers['set-cookie'];
    expect(session).toMatch(/^km_session=.*HttpOnly; SameSite=Lax/);
    expect(csrf).toMatch(/^km_csrf=/);
    expect(csrf).not.toMatch(/HttpOnly/);
  });
});

describe('admin PIN reset and credential changes', () => {
  it('forces a farmer to change a temporary PIN before anything else', async () => {
    env = makeApp();
    addAdmin(env.ctx);
    const farmer = await registerFarmer(env.app, env.ctx);
    const admin = await client(env.app);
    await admin.login('admin@example.test', 'admin-password-1');
    expect(
      (await admin.post(`/api/admin/farmers/${farmer.id}/reset-pin`, { temporaryPin: '999999' }))
        .status,
    ).toBe(204);
    const f = await client(env.app);
    const login = await f.login(farmer.body.phone, '999999');
    expect(login.body.user.mustChangeCredentials).toBe(true);
    const blocked = await f.get('/api/farmers/me');
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('must_change_credentials');
    expect(
      (await f.post('/api/auth/change-pin', { currentPin: '999999', newPin: '654321' })).status,
    ).toBe(204);
    expect((await f.get('/api/farmers/me')).status).toBe(200);
    expect((await (await client(env.app)).login(farmer.body.phone, '654321')).status).toBe(200);
  });

  it('changes a Mitra or admin password and rejects a wrong current password', async () => {
    env = makeApp();
    addAdmin(env.ctx);
    const c = await client(env.app);
    await c.login('admin@example.test', 'admin-password-1');
    expect(
      (
        await c.post('/api/auth/change-password', {
          currentPassword: 'nope-nope-nope',
          newPassword: 'another-long-one',
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await c.post('/api/auth/change-password', {
          currentPassword: 'admin-password-1',
          newPassword: 'another-long-one',
        })
      ).status,
    ).toBe(204);
    expect(
      (await (await client(env.app)).login('admin@example.test', 'another-long-one')).status,
    ).toBe(200);
  });
});
