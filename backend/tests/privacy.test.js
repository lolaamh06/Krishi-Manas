import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { farmerWithMitra, makeApp } from './helpers.js';

const SAFETY_YES = {
  loanOverdue: 'd90_plus',
  harvest: 'failed',
  landAcres: 1,
  market: 'inactive',
  wellbeing1: 'yes',
  wellbeing2: 'yes',
  wellbeing3: 'yes',
  wellbeing4: 'yes',
  safety: 'yes',
};
const SENSITIVE_KEYS = /wellbeing|safety|forced_by_safety|forcedBySafety/i;

describe('privacy', () => {
  const env = makeApp();
  const logged = [];
  const bodies = [];
  let farmer;

  beforeAll(async () => {
    for (const method of ['log', 'info', 'warn', 'error']) {
      vi.spyOn(console, method).mockImplementation((...args) =>
        logged.push(args.map(String).join(' ')),
      );
    }
    const writes = (chunk) => {
      logged.push(String(chunk));
      return true;
    };
    vi.spyOn(process.stdout, 'write').mockImplementation(writes);
    vi.spyOn(process.stderr, 'write').mockImplementation(writes);
    farmer = await farmerWithMitra(env);
    await farmer.c.login(farmer.body.phone, farmer.body.pin);
    const submit = await farmer.c.post('/api/farmers/me/checkins', { answers: SAFETY_YES });
    expect(submit.status).toBe(201);
    bodies.push(submit.body);
    for (const url of [
      '/api/farmers/me',
      '/api/farmers/me/scores',
      '/api/farmers/me/case',
      '/api/farmers/me/mitra',
      '/api/farmers/me/checkin/status',
      '/api/notifications',
      '/api/auth/me',
    ])
      bodies.push((await farmer.c.get(url)).body);
    bodies.push(
      (await farmer.c.post('/api/farmers/me/checkins', { answers: { loanOverdue: 'bogus' } })).body,
    );
    bodies.push((await farmer.c.get('/api/farmers/me/documents/9999')).body);
  });
  afterAll(() => {
    vi.restoreAllMocks();
    env.cleanup();
  });

  it('keeps wellbeing and safety fields out of every farmer-facing response and error', () => {
    for (const body of bodies) expect(JSON.stringify(body)).not.toMatch(SENSITIVE_KEYS);
  });

  it('keeps sensitive wording out of farmer notifications', () => {
    const rows = env.ctx.db
      .prepare('SELECT title, body FROM notifications WHERE user_id = ?')
      .all(farmer.id);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows)
      expect(`${row.title} ${row.body}`).not.toMatch(/wellbeing|safety|suicid|self.?harm/i);
  });

  it('keeps sensitive wording out of the SMS outbox', () => {
    const rows = env.ctx.db.prepare('SELECT body FROM sms_outbox').pluck().all();
    for (const body of rows) expect(body).not.toMatch(/wellbeing|safety|suicid|self.?harm/i);
  });

  it('stores answers only in checkin_answers and never in the audit log', () => {
    const audit = JSON.stringify(env.ctx.db.prepare('SELECT * FROM audit_log').all());
    expect(audit).not.toMatch(/wellbeing|safety/i);
    expect(
      env.ctx.db
        .prepare("SELECT COUNT(*) FROM checkin_answers WHERE question_id LIKE 'wellbeing%'")
        .pluck()
        .get(),
    ).toBe(4);
  });

  it('writes nothing about answers to the logs', () => {
    expect(logged.join('\n')).not.toMatch(/wellbeing|safety|"yes"/i);
  });
});
