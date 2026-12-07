import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  URGENT_ANSWERS,
  addMitra,
  adminClient,
  farmerWithMitra,
  makeApp,
  mitraClient,
  registerFarmer,
  talukId,
} from './helpers.js';

describe('admin additions', () => {
  const env = makeApp();
  let farmer;
  let mitra;
  let admin;
  let second;
  let other;
  beforeAll(async () => {
    farmer = await farmerWithMitra(env);
    second = addMitra(env.ctx, 'beed');
    mitra = await mitraClient(env.app, farmer.mitra);
    admin = await adminClient(env.app, env.ctx);
    other = await registerFarmer(env.app, env.ctx, 'beed');
    await farmer.c.post('/api/farmers/me/checkins', { answers: URGENT_ANSWERS });
  });
  afterAll(() => env.cleanup());

  describe('audit log', () => {
    it('lists entries newest first with filters', async () => {
      const res = await admin.get('/api/admin/audit?limit=5');
      expect(res.status).toBe(200);
      expect(res.body.items.length).toBeGreaterThan(0);
      const ids = res.body.items.map((i) => i.id);
      expect(ids).toEqual([...ids].sort((a, b) => b - a));
      const filtered = await admin.get('/api/admin/audit?action=farmer.assigned');
      expect(filtered.body.items.every((i) => i.action.startsWith('farmer.assigned'))).toBe(true);
    });
    it('rejects a bad filter and refuses other roles', async () => {
      expect((await admin.get('/api/admin/audit?limit=9999')).status).toBe(400);
      expect((await mitra.get('/api/admin/audit')).status).toBe(403);
      expect((await farmer.c.get('/api/admin/audit')).status).toBe(403);
    });
    it('never carries answers', async () => {
      const text = JSON.stringify((await admin.get('/api/admin/audit?limit=100')).body);
      expect(text).not.toMatch(/wellbeing1|safety"|thoughts/i);
    });
  });

  describe('Mitra detail and capacity', () => {
    it('returns the Mitra, their farmers and performance', async () => {
      const res = await admin.get(`/api/admin/mitras/${farmer.mitra.id}`);
      expect(res.status).toBe(200);
      expect(res.body.mitra.id).toBe(farmer.mitra.id);
      expect(res.body.farmers.some((f) => f.id === farmer.id)).toBe(true);
      expect(res.body.performance).toHaveProperty('cases');
    });
    it('is 404 for an unknown Mitra and 403 for a Mitra', async () => {
      expect((await admin.get('/api/admin/mitras/99999')).status).toBe(404);
      expect((await mitra.get(`/api/admin/mitras/${farmer.mitra.id}`)).status).toBe(403);
    });
    it('changes capacity, audits it and validates the range', async () => {
      const res = await admin.patch(`/api/admin/mitras/${second.id}`, { capacity: 12 });
      expect(res.status).toBe(200);
      expect(res.body.mitra.capacity).toBe(12);
      expect((await admin.patch(`/api/admin/mitras/${second.id}`, { capacity: 0 })).status).toBe(
        400,
      );
      expect(
        (await admin.patch(`/api/admin/mitras/${second.id}`, { capacity: 5, x: 1 })).status,
      ).toBe(400);
      expect((await admin.patch('/api/admin/mitras/99999', { capacity: 5 })).status).toBe(404);
      expect((await mitra.patch(`/api/admin/mitras/${second.id}`, { capacity: 5 })).status).toBe(
        403,
      );
      const audit = await admin.get('/api/admin/audit?action=mitra.capacity');
      expect(audit.body.total).toBeGreaterThan(0);
    });
  });

  describe('direct reassignment', () => {
    it('needs a note and a real farmer', async () => {
      expect((await admin.post(`/api/admin/farmers/${other.id}/reassign`, {})).status).toBe(400);
      expect(
        (await admin.post('/api/admin/farmers/99999/reassign', { note: 'Moving house' })).status,
      ).toBe(404);
    });
    it('is for admins only', async () => {
      const body = { note: 'Moving house' };
      expect((await mitra.post(`/api/admin/farmers/${farmer.id}/reassign`, body)).status).toBe(403);
      expect((await farmer.c.post(`/api/admin/farmers/${farmer.id}/reassign`, body)).status).toBe(
        403,
      );
    });
    it('moves the farmer, and the old Mitra loses access', async () => {
      const res = await admin.post(`/api/admin/farmers/${farmer.id}/reassign`, {
        mitraId: second.id,
        note: 'Balance the load',
      });
      expect(res.status).toBe(200);
      expect(res.body.newMitraId).toBe(second.id);
      expect((await mitra.get(`/api/mitras/me/farmers/${farmer.id}`)).status).toBe(403);
      const again = await admin.post(`/api/admin/farmers/${farmer.id}/reassign`, {
        mitraId: second.id,
        note: 'Same Mitra again',
      });
      expect(again.status).toBe(400);
    });
  });

  describe('broadcast preview', () => {
    it('counts recipients for all and for a taluk', async () => {
      const all = await admin.post('/api/admin/broadcasts/preview', { audience: 'all' });
      expect(all.status).toBe(200);
      expect(all.body.recipients).toBeGreaterThanOrEqual(2);
      const taluk = await admin.post('/api/admin/broadcasts/preview', {
        audience: 'taluk',
        talukId: talukId(env.ctx, 'beed'),
      });
      expect(taluk.body.recipients).toBeGreaterThanOrEqual(2);
    });
    it('validates and refuses other roles', async () => {
      expect(
        (await admin.post('/api/admin/broadcasts/preview', { audience: 'taluk' })).status,
      ).toBe(400);
      expect(
        (await admin.post('/api/admin/broadcasts/preview', { audience: 'nobody' })).status,
      ).toBe(400);
      expect((await mitra.post('/api/admin/broadcasts/preview', { audience: 'all' })).status).toBe(
        403,
      );
    });
  });

  describe('analytics filters', () => {
    it('adds heatmap, pillars and scheme uptake by taluk', async () => {
      const res = await admin.get('/api/admin/analytics?weeks=6');
      expect(res.status).toBe(200);
      expect(res.body.zoneTrend).toHaveLength(6);
      expect(res.body.urgentHeatmap[0].weeks).toHaveLength(6);
      expect(Array.isArray(res.body.pillarsByTaluk)).toBe(true);
      expect(Array.isArray(res.body.schemeUptakeByTaluk)).toBe(true);
    });
    it('filters by taluk and validates the query', async () => {
      const id = talukId(env.ctx, 'beed');
      const res = await admin.get(`/api/admin/analytics?talukId=${id}`);
      expect(res.body.funnel[0].count).toBeGreaterThanOrEqual(2);
      const none = await admin.get(`/api/admin/analytics?talukId=${talukId(env.ctx, 'parli')}`);
      expect(none.body.funnel[0].count).toBe(0);
      expect((await admin.get('/api/admin/analytics?weeks=1')).status).toBe(400);
    });
    it('does not give the wellbeing pillar per farmer', async () => {
      const text = JSON.stringify((await admin.get('/api/admin/analytics')).body);
      expect(text).not.toMatch(/"farmerId"|"name":"Sample Farmer/);
    });
  });

  describe('farmer list overdue filter', () => {
    it('lists only farmers whose check-in is past 14 days', async () => {
      const before = await admin.get('/api/admin/farmers?overdue=true');
      expect(before.body.items.some((f) => f.id === farmer.id)).toBe(false);
      env.clock.advanceMinutes(15 * 24 * 60);
      const after = await admin.get('/api/admin/farmers?overdue=true');
      expect(after.body.items.some((f) => f.id === farmer.id)).toBe(true);
    });
  });
});

describe('Mitra-side reassignment request', () => {
  const env = makeApp();
  let farmer;
  let mitra;
  let stranger;
  let admin;
  beforeAll(async () => {
    farmer = await farmerWithMitra(env);
    mitra = await mitraClient(env.app, farmer.mitra);
    const otherMitra = addMitra(env.ctx, 'beed');
    stranger = await mitraClient(env.app, otherMitra);
    admin = await adminClient(env.app, env.ctx);
  });
  afterAll(() => env.cleanup());
  const path = () => `/api/mitras/me/farmers/${farmer.id}/reassignment-requests`;

  it('rejects a missing reason', async () => {
    expect((await mitra.post(path(), {})).status).toBe(400);
    expect((await mitra.post(path(), { reason: 'x' })).status).toBe(400);
  });
  it('refuses a Mitra who is not assigned to the farmer', async () => {
    expect((await stranger.post(path(), { reason: 'Too far away' })).status).toBe(403);
  });
  it('refuses farmers and admins', async () => {
    expect((await farmer.c.post(path(), { reason: 'Too far away' })).status).toBe(403);
    expect((await admin.post(path(), { reason: 'Too far away' })).status).toBe(403);
  });
  it('creates one pending request that admins see, and no duplicate', async () => {
    const first = await mitra.post(path(), { reason: 'Too far away' });
    expect(first.status).toBe(201);
    expect((await mitra.post(path(), { reason: 'Too far away' })).status).toBe(200);
    const list = await admin.get('/api/admin/reassignments?status=pending');
    const mine = list.body.requests.filter((r) => r.farmerId === farmer.id);
    expect(mine).toHaveLength(1);
    expect(mine[0].reason).toMatch(/Requested by the Mitra/);
  });
});

describe('weekly series for tiles', () => {
  const env = makeApp();
  let admin;
  beforeAll(async () => {
    await farmerWithMitra(env);
    admin = await adminClient(env.app, env.ctx);
  });
  afterAll(() => env.cleanup());
  it('returns one real row per week with every tile series', async () => {
    const res = await admin.get('/api/admin/analytics?weeks=5');
    expect(res.body.weekly).toHaveLength(5);
    const last = res.body.weekly.at(-1);
    expect(last.farmers).toBe(1);
    for (const key of ['activeCases', 'criticalCases', 'unassigned', 'compliance'])
      expect(last).toHaveProperty(key);
  });
});

describe('admin farmer detail history', () => {
  const env = makeApp();
  let farmer;
  let mitra;
  let admin;
  beforeAll(async () => {
    farmer = await farmerWithMitra(env);
    mitra = await mitraClient(env.app, farmer.mitra);
    admin = await adminClient(env.app, env.ctx);
    await farmer.c.post('/api/farmers/me/checkins', { answers: URGENT_ANSWERS });
  });
  afterAll(() => env.cleanup());
  it('gives admins cases and Mitra history, and Mitras neither', async () => {
    const res = await admin.get(`/api/admin/farmers/${farmer.id}`);
    expect(res.body.farmer.cases.length).toBeGreaterThan(0);
    expect(res.body.farmer.mitraHistory[0].mitraId).toBe(farmer.mitra.id);
    const asMitra = await mitra.get(`/api/mitras/me/farmers/${farmer.id}`);
    expect(asMitra.body.farmer.cases).toBeUndefined();
    expect(asMitra.body.farmer.mitraHistory).toBeUndefined();
  });
});

describe('Mitra decisions carry a note', () => {
  const env = makeApp();
  let admin;
  beforeAll(async () => {
    admin = await adminClient(env.app, env.ctx);
  });
  afterAll(() => env.cleanup());
  it('requires a note to reject, accepts one to approve, and audits it', async () => {
    const a = addMitra(env.ctx, 'beed', { approved: false });
    const b = addMitra(env.ctx, 'beed', { approved: false });
    expect((await admin.post(`/api/admin/mitras/${a.id}/reject`, {})).status).toBe(400);
    expect(
      (await admin.post(`/api/admin/mitras/${a.id}/reject`, { note: 'Not in our area' })).status,
    ).toBe(204);
    expect(
      (await admin.post(`/api/admin/mitras/${b.id}/approve`, { note: 'Checked in person' })).status,
    ).toBe(204);
    const audit = await admin.get('/api/admin/audit?action=mitra.');
    expect(audit.body.items.some((i) => i.meta?.note === 'Not in our area')).toBe(true);
  });
});
