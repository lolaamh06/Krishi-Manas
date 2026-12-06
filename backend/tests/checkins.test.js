import { afterEach, describe, expect, it } from 'vitest';
import {
  ALL_ANSWERS_SAFE,
  URGENT_ANSWERS,
  WATCH_ANSWERS,
  adminClient,
  farmerWithMitra,
  mitraClient,
  talukId,
} from './helpers.js';

let env;
afterEach(() => env?.cleanup());

const submit = (c, answers) => c.post('/api/farmers/me/checkins', { answers });
const scores = (ctx, id) =>
  ctx.db.prepare('SELECT * FROM scores WHERE farmer_id = ? ORDER BY id').all(id);

describe('check-in flow', () => {
  it('lists the questions, all skippable', async () => {
    env = (await import('./helpers.js')).makeApp();
    const { c } = await farmerWithMitra(env);
    const res = await c.get('/api/farmers/me/checkin/questions');
    expect(res.body.questions).toHaveLength(9);
    expect(res.body.questions.every((q) => q.skippable)).toBe(true);
  });

  it('reports onboarding incomplete until the first check-in, then the 14 day schedule', async () => {
    env = (await import('./helpers.js')).makeApp();
    const { c } = await farmerWithMitra(env);
    expect((await c.get('/api/farmers/me/checkin/status')).body).toMatchObject({
      onboardingIncomplete: true,
      dueNow: true,
    });
    const first = await submit(c, ALL_ANSWERS_SAFE);
    expect(first.status).toBe(201);
    const status = (await c.get('/api/farmers/me/checkin/status')).body;
    expect(status).toMatchObject({ onboardingIncomplete: false, dueNow: false });
    expect((await c.get('/api/auth/me')).body.user.onboardingIncomplete).toBe(false);
    env.clock.advanceMinutes(14 * 24 * 60 - 1);
    expect((await c.get('/api/farmers/me/checkin/status')).body.dueNow).toBe(false);
    env.clock.advanceMinutes(2);
    expect((await c.get('/api/farmers/me/checkin/status')).body.dueNow).toBe(true);
  });

  it('computes through the engine and shows the farmer no wellbeing pillar or internal reason', async () => {
    env = (await import('./helpers.js')).makeApp();
    const { c } = await farmerWithMitra(env);
    const res = await submit(c, { ...URGENT_ANSWERS, safety: 'no' });
    expect(res.body.score.zone).toBe('urgent');
    expect(res.body.score.pillars).toEqual({ F: 1, P: 1, M: res.body.score.pillars.M });
    expect(res.body.score.pillars.W).toBeUndefined();
    expect(
      res.body.score.reasons.every(
        (r) => !['wellbeing_concerns', 'safety_override'].includes(r.code),
      ),
    ).toBe(true);
    expect(JSON.stringify(res.body)).not.toMatch(/wellbeing|safety|forced/i);
  });

  it('stores skipped answers as skipped, flags the score partial and counts a skip as not yes', async () => {
    env = (await import('./helpers.js')).makeApp();
    const { c, id } = await farmerWithMitra(env);
    const res = await submit(c, {
      loanOverdue: 'none',
      harvest: 'good',
      market: 'active',
      wellbeing1: 'yes',
    });
    expect(res.body.score.partial).toBe(true);
    const rows = env.ctx.db
      .prepare('SELECT question_id, answer, skipped FROM checkin_answers')
      .all();
    expect(rows).toHaveLength(9);
    expect(rows.find((r) => r.question_id === 'wellbeing2')).toMatchObject({
      answer: null,
      skipped: 1,
    });
    expect(rows.find((r) => r.question_id === 'wellbeing1')).toMatchObject({
      answer: 'yes',
      skipped: 0,
    });
    expect(scores(env.ctx, id)[0].pillar_w).toBe(0.25);
  });

  it('accepts a fully skipped check-in', async () => {
    env = (await import('./helpers.js')).makeApp();
    const { c } = await farmerWithMitra(env);
    const res = await submit(c, {});
    expect(res.status).toBe(201);
    expect(res.body.score.partial).toBe(true);
  });

  it('validates answers and rejects unknown ids', async () => {
    env = (await import('./helpers.js')).makeApp();
    const { c } = await farmerWithMitra(env);
    expect((await submit(c, { loanOverdue: 'banana' })).status).toBe(400);
    expect((await submit(c, { landAcres: -3 })).status).toBe(400);
    expect((await submit(c, { wellbeing1: 'maybe' })).status).toBe(400);
    expect((await submit(c, { mystery: 'yes' })).status).toBe(400);
  });

  it('smooths a fall against the previous check-in and keeps that baseline across recomputes', async () => {
    env = (await import('./helpers.js')).makeApp();
    const admin = await adminClient(env.app, env.ctx);
    const { c, id } = await farmerWithMitra(env);
    const first = (await submit(c, WATCH_ANSWERS)).body.score.final;
    env.clock.advanceMinutes(15 * 24 * 60);
    const second = (await submit(c, ALL_ANSWERS_SAFE)).body.score.final;
    expect(second).toBe(Math.round(0.7 * 0 + 0.3 * first));
    // A recompute stores a new row but the next check-in still uses the second check-in's final as baseline.
    const taluk = talukId(env.ctx, 'beed');
    expect(
      (
        await admin.post('/api/admin/weather-advisory', {
          talukId: taluk,
          advisory: 'flood',
          confirm: true,
        })
      ).status,
    ).toBe(200);
    const rows = scores(env.ctx, id);
    expect(rows.at(-1)).toMatchObject({ source: 'recompute', baseline_final: first });
    env.clock.advanceMinutes(15 * 24 * 60);
    await submit(c, ALL_ANSWERS_SAFE);
    expect(scores(env.ctx, id).at(-1).baseline_final).toBe(second);
  });

  it('returns score history with the trend and no internal reasons', async () => {
    env = (await import('./helpers.js')).makeApp();
    const { c } = await farmerWithMitra(env);
    await submit(c, WATCH_ANSWERS);
    env.clock.advanceMinutes(15 * 24 * 60);
    await submit(c, URGENT_ANSWERS);
    const history = (await c.get('/api/farmers/me/scores')).body.scores;
    expect(history).toHaveLength(2);
    expect(history[0].trend).toBe('worsening');
    expect(JSON.stringify(history)).not.toMatch(/wellbeing_concerns|safety_override/);
  });

  it('previews a score without storing anything or scoring wellbeing', async () => {
    env = (await import('./helpers.js')).makeApp();
    const { c } = await farmerWithMitra(env);
    const res = await c.post('/api/farmers/me/score-preview', {
      loanOverdue: 'd90_plus',
      harvest: 'failed',
      landAcres: 1,
      market: 'inactive',
    });
    expect(res.status).toBe(200);
    expect(res.body.partial).toBe(true);
    expect(res.body.pillars.W).toBeUndefined();
    expect(env.ctx.db.prepare('SELECT COUNT(*) FROM scores').pluck().get()).toBe(0);
    expect((await c.post('/api/farmers/me/score-preview', { loanOverdue: 'none' })).status).toBe(
      400,
    );
  });
});

describe('verified facts and discrepancies', () => {
  it('overrides the farmer answer, creates a discrepancy and recomputes', async () => {
    env = (await import('./helpers.js')).makeApp();
    const { c, id, mitra } = await farmerWithMitra(env);
    const before = (await submit(c, ALL_ANSWERS_SAFE)).body.score.final;
    const m = await mitraClient(env.app, mitra);
    const res = await m.post(`/api/mitras/me/farmers/${id}/verify`, {
      facts: { loanOverdue: 'd90_plus' },
      note: 'Saw the bank letter',
    });
    expect(res.status).toBe(201);
    expect(res.body.score).toBeGreaterThan(before);
    const rows = scores(env.ctx, id);
    expect(rows.at(-1)).toMatchObject({ source: 'recompute', loan: 'd90_plus' });
    const detail = (await m.get(`/api/mitras/me/farmers/${id}`)).body.farmer;
    expect(detail.discrepancies[0]).toMatchObject({
      field: 'loanOverdue',
      farmerValue: 'none',
      verifiedValue: 'd90_plus',
      origin: 'verification',
    });
    // The verified fact keeps driving the next check-in even if the farmer repeats the old answer, and it is flagged.
    env.clock.advanceMinutes(15 * 24 * 60);
    await submit(c, ALL_ANSWERS_SAFE);
    expect(scores(env.ctx, id).at(-1).loan).toBe('d90_plus');
    const flagged = env.ctx.db
      .prepare("SELECT origin FROM discrepancies WHERE origin = 'checkin'")
      .all();
    expect(flagged).toHaveLength(1);
  });

  it('lets a newer Mitra update replace an older one', async () => {
    env = (await import('./helpers.js')).makeApp();
    const { c, id, mitra } = await farmerWithMitra(env);
    await submit(c, ALL_ANSWERS_SAFE);
    const m = await mitraClient(env.app, mitra);
    await m.post(`/api/mitras/me/farmers/${id}/verify`, {
      facts: { loanOverdue: 'd90_plus' },
      note: 'first',
    });
    await m.post(`/api/mitras/me/farmers/${id}/verify`, {
      facts: { loanOverdue: 'none' },
      note: 'paid off',
    });
    expect(scores(env.ctx, id).at(-1).loan).toBe('none');
  });

  it('hides discrepancies from the farmer and requires a note and an assigned Mitra', async () => {
    env = (await import('./helpers.js')).makeApp();
    const { c, id, mitra } = await farmerWithMitra(env);
    await submit(c, ALL_ANSWERS_SAFE);
    const m = await mitraClient(env.app, mitra);
    expect(
      (await m.post(`/api/mitras/me/farmers/${id}/verify`, { facts: { loanOverdue: 'd90_plus' } }))
        .status,
    ).toBe(400);
    expect(
      (await m.post(`/api/mitras/me/farmers/${id}/verify`, { facts: {}, note: 'x' })).status,
    ).toBe(400);
    const { addMitra } = await import('./helpers.js');
    const other = await mitraClient(env.app, addMitra(env.ctx, 'beed'));
    expect(
      (
        await other.post(`/api/mitras/me/farmers/${id}/verify`, {
          facts: { harvest: 'failed' },
          note: 'x',
        })
      ).status,
    ).toBe(403);
    const mine = await c.get('/api/farmers/me');
    expect(JSON.stringify(mine.body)).not.toMatch(/discrepanc/i);
  });
});

describe('weather advisory and settings', () => {
  it('previews without writing, applies only with confirm and recomputes in one go', async () => {
    env = (await import('./helpers.js')).makeApp();
    const admin = await adminClient(env.app, env.ctx);
    const { c, id } = await farmerWithMitra(env);
    await submit(c, {
      ...WATCH_ANSWERS,
      loanOverdue: 'd90_plus',
      harvest: 'failed',
      landAcres: 2,
      market: 'inactive',
    });
    const taluk = talukId(env.ctx, 'beed');
    const preview = await admin.post('/api/admin/weather-advisory/preview', {
      talukId: taluk,
      advisory: 'drought',
    });
    expect(preview.body).toMatchObject({ farmersAffected: 1 });
    expect(scores(env.ctx, id)).toHaveLength(1);
    expect(env.ctx.db.prepare('SELECT weather FROM taluks WHERE id = ?').pluck().get(taluk)).toBe(
      'none',
    );
    expect(
      (await admin.post('/api/admin/weather-advisory', { talukId: taluk, advisory: 'drought' }))
        .status,
    ).toBe(400);
    const applied = await admin.post('/api/admin/weather-advisory', {
      talukId: taluk,
      advisory: 'drought',
      confirm: true,
    });
    expect(applied.body.recomputed).toBe(1);
    expect(scores(env.ctx, id).at(-1)).toMatchObject({ source: 'recompute', weather: 'drought' });
  });

  it('opens a case and sends one grouped notification per recipient when an advisory pushes a farmer to Urgent', async () => {
    env = (await import('./helpers.js')).makeApp();
    const admin = await adminClient(env.app, env.ctx);
    const { c, id, mitra } = await farmerWithMitra(env);
    const nearUrgent = {
      loanOverdue: 'd31_90',
      harvest: 'partial',
      landAcres: 5,
      market: 'low',
      wellbeing1: 'yes',
      wellbeing2: 'yes',
      wellbeing3: 'no',
      wellbeing4: 'no',
      safety: 'no',
    };
    const first = (await submit(c, nearUrgent)).body.score;
    expect(first.zone).toBe('watch');
    const taluk = talukId(env.ctx, 'beed');
    const preview = (
      await admin.post('/api/admin/weather-advisory/preview', { talukId: taluk, advisory: 'flood' })
    ).body;
    expect(preview.casesToOpen).toBe(1);
    await admin.post('/api/admin/weather-advisory', {
      talukId: taluk,
      advisory: 'flood',
      confirm: true,
    });
    expect(
      env.ctx.db.prepare('SELECT COUNT(*) FROM cases WHERE farmer_id = ?').pluck().get(id),
    ).toBe(1);
    const mitraNotes = env.ctx.db
      .prepare("SELECT kind FROM notifications WHERE user_id = ? AND kind LIKE 'case%'")
      .pluck()
      .all(mitra.id);
    expect(mitraNotes).toEqual(['cases_opened']);
  });

  it('validates settings and audit-logs changes; weight changes apply only to later scores', async () => {
    env = (await import('./helpers.js')).makeApp();
    const admin = await adminClient(env.app, env.ctx);
    const { c, id } = await farmerWithMitra(env);
    const first = (await submit(c, WATCH_ANSWERS)).body.score.final;
    expect(
      (await admin.put('/api/admin/settings', { 'dpi.weights': { F: 10, P: 10, M: 10, W: 10 } }))
        .status,
    ).toBe(400);
    expect(
      (await admin.put('/api/admin/settings', { 'dpi.zones': { safeBelow: 70, urgentFrom: 60 } }))
        .status,
    ).toBe(400);
    expect((await admin.put('/api/admin/settings', { unknown: 1 })).status).toBe(400);
    const ok = await admin.put('/api/admin/settings', {
      'dpi.weights': { F: 60, P: 20, M: 10, W: 10 },
    });
    expect(ok.status).toBe(200);
    expect(scores(env.ctx, id)[0].final).toBe(first);
    expect(
      env.ctx.db
        .prepare("SELECT COUNT(*) FROM audit_log WHERE action = 'settings.updated'")
        .pluck()
        .get(),
    ).toBe(1);
    env.clock.advanceMinutes(15 * 24 * 60);
    const second = (await submit(c, WATCH_ANSWERS)).body.score;
    expect(second.final).not.toBe(first);
    expect(JSON.parse(scores(env.ctx, id)[1].config_json).weights.F).toBe(60);
    expect(JSON.parse(scores(env.ctx, id)[0].config_json).weights.F).toBe(30);
  });
});
