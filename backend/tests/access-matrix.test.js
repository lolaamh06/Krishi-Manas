import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { adminClient, client, farmerWithMitra, makeApp, mitraClient } from './helpers.js';

const ROLES = ['farmer', 'mitra', 'admin'];
const concrete = (path) => path.replace(/:[A-Za-z]+/g, '1');

describe('access matrix over the route registry', () => {
  const env = makeApp();
  let routes;
  const clients = {};

  beforeAll(async () => {
    routes = env.app.locals.routes;
    const { mitra, c } = await farmerWithMitra(env);
    clients.farmer = c;
    clients.mitra = await mitraClient(env.app, mitra);
    clients.admin = await adminClient(env.app, env.ctx);
    clients.anonymous = await client(env.app);
  });
  afterAll(() => env.cleanup());

  it('registers a meaningful number of routes', () => {
    expect(routes.length).toBeGreaterThan(60);
  });

  it('answers 401 to anonymous callers on every protected route', async () => {
    const failures = [];
    for (const r of routes.filter((x) => x.roles !== 'public')) {
      const res = await clients.anonymous[r.method](
        concrete(r.path),
        r.method === 'get' ? undefined : {},
      );
      if (res.status !== 401) failures.push(`${r.method.toUpperCase()} ${r.path} -> ${res.status}`);
    }
    expect(failures).toEqual([]);
  });

  it('answers 403 to every signed-in role that the route does not list', async () => {
    const failures = [];
    for (const r of routes.filter((x) => x.roles !== 'public')) {
      for (const role of ROLES.filter((x) => !r.roles.includes(x))) {
        const res = await clients[role][r.method](
          concrete(r.path),
          r.method === 'get' ? undefined : {},
        );
        if (res.status !== 403)
          failures.push(`${role} ${r.method.toUpperCase()} ${r.path} -> ${res.status}`);
      }
    }
    expect(failures).toEqual([]);
  });

  it('lets public routes through without a session', async () => {
    for (const r of routes.filter((x) => x.roles === 'public' && x.method === 'get')) {
      const res = await clients.anonymous.get(concrete(r.path));
      expect([401, 403], `${r.path}`).not.toContain(res.status);
    }
  });

  it('rejects state-changing calls without a CSRF token', async () => {
    const res = await clients.admin.post('/api/auth/logout', {}, { csrf: false });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('csrf_invalid');
  });

  it('keeps public score-demo available without a session', async () => {
    const res = await clients.anonymous.post('/api/public/score-demo', {}, { csrf: false });
    expect(res.status).not.toBe(401);
  });
});
