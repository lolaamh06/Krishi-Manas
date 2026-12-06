import http from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  URGENT_ANSWERS,
  addMitra,
  adminClient,
  client,
  farmerWithMitra,
  makeApp,
  mitraClient,
  registerFarmer,
} from './helpers.js';

const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(64),
]);
const PDF = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(64)]);

describe('documents', () => {
  const env = makeApp();
  let farmer;
  let mitra;
  let admin;
  let other;
  beforeAll(async () => {
    farmer = await farmerWithMitra(env);
    mitra = await mitraClient(env.app, farmer.mitra);
    admin = await adminClient(env.app, env.ctx);
    other = await registerFarmer(env.app, env.ctx, 'beed');
  });
  afterAll(() => env.cleanup());

  const upload = (c, buffer, filename, type = 'land_record') =>
    c.agent
      .post('/api/farmers/me/documents')
      .set('x-csrf-token', c.token)
      .field('type', type)
      .attach('file', buffer, filename);

  it('stores a PDF and lets the assigned Mitra, an admin and the owner read it', async () => {
    const res = await upload(farmer.c, PDF, 'record.pdf');
    expect(res.status).toBe(201);
    const id = res.body.id ?? res.body.document?.id;
    for (const c of [farmer.c, mitra, admin]) {
      const file = await c.get(`/api/documents/${id}/file`);
      expect(file.status).toBe(200);
    }
    expect((await other.c.get(`/api/documents/${id}/file`)).status).toBe(404);
  });

  it('rejects a file whose bytes do not match its extension', async () => {
    const res = await upload(farmer.c, Buffer.from('MZ not a pdf at all'), 'fake.pdf');
    expect(res.status).toBe(400);
  });

  it('rejects files over 5 MB', async () => {
    const res = await upload(
      farmer.c,
      Buffer.concat([PDF, Buffer.alloc(5 * 1024 * 1024)]),
      'big.pdf',
    );
    expect(res.status).toBe(413);
  });

  it('never uses the client file name on disk', async () => {
    const res = await upload(farmer.c, PNG, '../../evil.png');
    expect(res.status).toBe(201);
    expect(JSON.stringify(res.body)).not.toContain('..');
    const stored = env.ctx.db
      .prepare('SELECT stored_name FROM documents ORDER BY id DESC')
      .pluck()
      .get();
    expect(stored).not.toMatch(/evil|\.\./);
  });

  it('lets only the owner delete', async () => {
    const id = env.ctx.db.prepare('SELECT id FROM documents ORDER BY id DESC').pluck().get();
    expect((await other.c.delete(`/api/farmers/me/documents/${id}`)).status).toBeGreaterThanOrEqual(
      403,
    );
    expect((await farmer.c.delete(`/api/farmers/me/documents/${id}`)).status).toBe(204);
  });
});

describe('schemes, tasks, visits, approval', () => {
  const env = makeApp();
  let farmer;
  let mitra;
  let admin;
  beforeAll(async () => {
    farmer = await farmerWithMitra(env);
    mitra = await mitraClient(env.app, farmer.mitra);
    admin = await adminClient(env.app, env.ctx);
  });
  afterAll(() => env.cleanup());

  it('lists sample schemes with the verify notice', async () => {
    const res = await farmer.c.get('/api/schemes');
    expect(res.status).toBe(200);
    expect(res.body.sampleNotice).toMatch(/verify/i);
    expect(res.body.schemes.length).toBeGreaterThan(0);
  });

  it('records a scheme state and rejects an unknown scheme', async () => {
    const slug = (await farmer.c.get('/api/schemes')).body.schemes[0].slug;
    expect(
      (await farmer.c.put(`/api/farmers/me/schemes/${slug}`, { state: 'interested' })).status,
    ).toBe(204);
    expect(
      (await farmer.c.put('/api/farmers/me/schemes/nope', { state: 'interested' })).status,
    ).toBe(404);
  });

  it('creates, updates and lists Mitra tasks', async () => {
    const created = await mitra.post('/api/mitras/me/tasks', {
      title: 'Call the farmer',
      farmerId: farmer.id,
    });
    expect(created.status).toBe(201);
    const id = created.body.id ?? created.body.task?.id;
    expect((await mitra.get('/api/mitras/me/tasks')).body.tasks.length).toBe(1);
    expect((await mitra.patch(`/api/mitras/me/tasks/${id}`, { done: true })).status).toBe(204);
    expect((await mitra.post('/api/mitras/me/tasks', { title: '' })).status).toBe(400);
  });

  it('records a visit with the checklist and refuses another Mitra', async () => {
    const body = {
      outcome: 'met',
      notes: 'Met the farmer at home.',
      checklist: [{ id: 1, done: true }],
    };
    expect((await mitra.post(`/api/mitras/me/farmers/${farmer.id}/visits`, body)).status).toBe(201);
    expect((await mitra.get('/api/mitras/me/checklist')).body.items.length).toBe(6);
    const stranger = await mitraClient(env.app, addMitra(env.ctx, 'ashti'));
    expect((await stranger.post(`/api/mitras/me/farmers/${farmer.id}/visits`, body)).status).toBe(
      403,
    );
  });

  it('keeps a pending Mitra out until an admin approves', async () => {
    const pending = addMitra(env.ctx, 'kaij', { approved: false });
    const c = await client(env.app);
    const login = await c.login(pending.email, pending.password);
    expect(login.status).toBe(403);
    expect((await admin.post(`/api/admin/mitras/${pending.id}/approve`)).status).toBe(204);
    expect((await (await client(env.app)).login(pending.email, pending.password)).status).toBe(200);
  });
});

describe('analytics, broadcasts and reports', () => {
  const env = makeApp();
  let admin;
  let farmer;
  beforeAll(async () => {
    farmer = await farmerWithMitra(env);
    await farmer.c.post('/api/farmers/me/checkins', { answers: { ...URGENT_ANSWERS } });
    admin = await adminClient(env.app, env.ctx);
  });
  afterAll(() => env.cleanup());

  it('returns aggregates only, with the documented sections', async () => {
    const res = await admin.get('/api/admin/analytics');
    expect(res.status).toBe(200);
    for (const key of [
      'zoneDistribution',
      'casesByState',
      'responseTimes',
      'talukBreakdown',
      'funnel',
      'scoreHistogram',
      'mitraLoad',
      'schemeUptake',
    ]) {
      expect(res.body, key).toHaveProperty(key);
    }
    expect(JSON.stringify(res.body)).not.toMatch(/wellbeing|safety/i);
  });

  it('sends a broadcast to every farmer without sensitive wording', async () => {
    const res = await admin.post('/api/admin/broadcasts', {
      audience: 'all',
      message: 'Please complete your check-in.',
    });
    expect(res.status).toBe(201);
    expect(
      (
        await admin.post('/api/admin/broadcasts', {
          audience: 'all',
          message: 'Your wellbeing matters',
        })
      ).status,
    ).toBe(400);
    expect(
      (await admin.post('/api/admin/broadcasts', { audience: 'taluk', message: 'Hello' })).status,
    ).toBe(400);
    expect(
      (await farmer.c.get('/api/notifications')).body.notifications.some((n) =>
        /check-in/.test(n.body),
      ),
    ).toBe(true);
  });

  it('exports CSVs without wellbeing, safety or trigger columns', async () => {
    for (const name of ['farmers', 'cases', 'mitras']) {
      const res = await admin.get(`/api/admin/reports/${name}.csv`);
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toMatch(/text\/csv/);
      const header = res.text.split('\n')[0];
      expect(header).not.toMatch(/wellbeing|safety|trigger|reason|answer/i);
    }
  });
});

describe('server-sent events', () => {
  const env = makeApp();
  let server;
  let farmer;
  beforeAll(async () => {
    farmer = await farmerWithMitra(env);
    await new Promise((resolve) => {
      server = http.createServer(env.app).listen(0, resolve);
    });
  });
  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
    env.cleanup();
  });

  const listen = (headers) =>
    new Promise((resolve, reject) => {
      const req = http.get({ port: server.address().port, path: '/api/events', headers }, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
          if (/event: notification/.test(data) && /\n\n$/.test(data)) {
            req.destroy();
            resolve({ status: res.statusCode, type: res.headers['content-type'], data });
          }
        });
      });
      req.on('error', (e) => (e.code === 'ECONNRESET' ? null : reject(e)));
      setTimeout(() => {
        req.destroy();
        reject(new Error('no event received'));
      }, 4000);
    });

  const sessionHeaders = async () => {
    const c = await client(env.app);
    await c.login(farmer.body.phone, farmer.body.pin);
    const cookies = c.agent.jar.getCookies({
      domain: '127.0.0.1',
      path: '/',
      secure: false,
      script: false,
    });
    return { cookie: cookies.map((k) => `${k.name}=${k.value}`).join('; ') };
  };

  it('requires a session', async () => {
    const res = await new Promise((resolve) =>
      http.get({ port: server.address().port, path: '/api/events' }, resolve),
    );
    expect(res.statusCode).toBe(401);
    res.resume();
  });

  it('delivers a live notification and replays missed ones after Last-Event-ID', async () => {
    const headers = await sessionHeaders();
    const first = listen(headers);
    await new Promise((r) => setTimeout(r, 100));
    await farmer.c.post('/api/farmers/me/sos');
    const live = await first;
    expect(live.status).toBe(200);
    expect(live.type).toMatch(/text\/event-stream/);
    const id = Number(/id: (\d+)/.exec(live.data)[1]);
    expect(id).toBeGreaterThan(0);
    const replay = await listen({ ...headers, 'last-event-id': String(id - 1) });
    expect(replay.data).toContain(`id: ${id}`);
  });
});
