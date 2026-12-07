import { afterEach, describe, expect, it } from 'vitest';
import { runEscalation } from '../src/modules/cases/service.js';
import {
  ALL_ANSWERS_SAFE,
  URGENT_ANSWERS,
  addAdmin,
  addMitra,
  adminClient,
  client,
  farmerWithMitra,
  makeApp,
  mitraClient,
  registerFarmer,
} from './helpers.js';

let env;
afterEach(() => env?.cleanup());

const submit = (c, answers) => c.post('/api/farmers/me/checkins', { answers });
const cases = (id) =>
  env.ctx.db.prepare('SELECT * FROM cases WHERE farmer_id = ? ORDER BY id').all(id);
const events = (caseId) =>
  env.ctx.db
    .prepare('SELECT kind FROM case_events WHERE case_id = ? ORDER BY id')
    .pluck()
    .all(caseId);
const notes = (userId) =>
  env.ctx.db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY id').all(userId);

async function setup({ admins = 1 } = {}) {
  env = makeApp();
  const adminIds = Array.from({ length: admins }, (_, i) =>
    addAdmin(env.ctx, `admin${i}@example.test`),
  );
  const farmer = await farmerWithMitra(env);
  const m = await mitraClient(env.app, farmer.mitra);
  return { ...farmer, m, adminIds };
}

describe('case triggers and priority', () => {
  it('opens a high-priority case when the first score is already Urgent', async () => {
    const { c, id, mitra } = await setup();
    await submit(c, URGENT_ANSWERS);
    const [row] = cases(id);
    expect(row).toMatchObject({
      status: 'open',
      priority: 'high',
      trigger: 'urgent',
      mitra_id: mitra.id,
    });
    expect(row.ack_deadline).toBe('2026-06-01T09:15:00.000Z');
  });

  it('keeps one open case per farmer and never lowers priority', async () => {
    const { c, id } = await setup();
    await submit(c, URGENT_ANSWERS);
    await c.post('/api/farmers/me/sos');
    env.clock.advanceMinutes(15 * 24 * 60);
    await submit(c, URGENT_ANSWERS);
    const rows = cases(id);
    expect(rows).toHaveLength(1);
    expect(rows[0].priority).toBe('critical');
  });

  it('opens a new case when the farmer is still Urgent at the next check-in after resolution', async () => {
    const { c, id, m } = await setup();
    await submit(c, URGENT_ANSWERS);
    const caseId = cases(id)[0].id;
    await m.post(`/api/cases/${caseId}/acknowledge`);
    await m.post(`/api/cases/${caseId}/resolve`, { note: 'Visited and sorted' });
    env.clock.advanceMinutes(15 * 24 * 60);
    await submit(c, URGENT_ANSWERS);
    expect(cases(id)).toHaveLength(2);
  });

  it('opens a critical case on a positive safety answer without exposing it to the farmer', async () => {
    const { c, id } = await setup();
    const res = await submit(c, { ...ALL_ANSWERS_SAFE, safety: 'yes' });
    expect(res.body.score.zone).toBe('urgent');
    expect(cases(id)[0]).toMatchObject({ priority: 'critical', trigger: 'safety' });
    const farmerNotes = JSON.stringify(notes(id));
    expect(farmerNotes).not.toMatch(/safety|wellbeing/i);
    expect(farmerNotes).toMatch(/14416/);
    const status = (await c.get('/api/farmers/me/case')).body;
    expect(Object.keys(status).sort()).toEqual([
      'caseId',
      'hasCase',
      'helpline',
      'open',
      'openedAt',
      'status',
    ]);
  });

  it('opens a case when a Mitra-verified fact pushes the farmer to Urgent', async () => {
    const { c, id, m } = await setup();
    await submit(c, {
      ...ALL_ANSWERS_SAFE,
      harvest: 'failed',
      landAcres: 1,
      market: 'inactive',
      wellbeing1: 'yes',
      wellbeing2: 'yes',
      wellbeing3: 'yes',
    });
    expect(cases(id)).toHaveLength(0);
    await m.post(`/api/mitras/me/farmers/${id}/verify`, {
      facts: { loanOverdue: 'd90_plus' },
      note: 'Bank letter',
    });
    expect(cases(id)).toHaveLength(1);
  });
});

describe('SOS', () => {
  it('opens a critical case at once, is never blocked by the check-in schedule and is idempotent', async () => {
    const { c, id } = await setup();
    const first = await c.post('/api/farmers/me/sos');
    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({ hasCase: true, status: 'waiting' });
    const row = cases(id)[0];
    expect(row).toMatchObject({ priority: 'critical', trigger: 'sos' });
    expect(row.ack_deadline).toBe('2026-06-01T09:10:00.000Z');
    const before = notes(id).length;
    env.clock.advanceMinutes(1);
    const again = await c.post('/api/farmers/me/sos');
    expect(again.status).toBe(200);
    expect(events(row.id).filter((k) => k === 'sos')).toHaveLength(1);
    expect(notes(id)).toHaveLength(before);
  });

  it('raises an existing high case to critical', async () => {
    const { c, id } = await setup();
    await submit(c, URGENT_ANSWERS);
    await c.post('/api/farmers/me/sos');
    const row = cases(id)[0];
    expect(row.priority).toBe('critical');
    expect(row.ack_deadline).toBe('2026-06-01T09:10:00.000Z');
  });

  it('sets needs_reack and a fresh deadline on an acknowledged case, cleared by acknowledging again', async () => {
    const { c, id, m } = await setup();
    await submit(c, URGENT_ANSWERS);
    const caseId = cases(id)[0].id;
    await m.post(`/api/cases/${caseId}/acknowledge`);
    env.clock.advanceMinutes(30);
    await c.post('/api/farmers/me/sos');
    expect(cases(id)[0]).toMatchObject({
      status: 'acknowledged',
      needs_reack: 1,
      priority: 'critical',
      ack_deadline: '2026-06-01T09:40:00.000Z',
    });
    expect((await m.post(`/api/cases/${caseId}/acknowledge`)).status).toBe(200);
    expect(cases(id)[0]).toMatchObject({ needs_reack: 0, ack_deadline: null });
    expect(events(caseId)).toContain('reacknowledged');
  });
});

describe('fan-out', () => {
  it('notifies the Mitra, every admin and the farmer in app and by SMS stub, with safe wording', async () => {
    const { c, id, mitra, adminIds } = await setup({ admins: 2 });
    await submit(c, { ...URGENT_ANSWERS, safety: 'yes' });
    for (const userId of [mitra.id, ...adminIds, id]) {
      const rows = env.ctx.db
        .prepare("SELECT * FROM notifications WHERE user_id = ? AND kind IN ('case','case_status')")
        .all(userId);
      expect(rows, `user ${userId}`).toHaveLength(1);
      expect(
        env.ctx.db
          .prepare(
            "SELECT COUNT(*) FROM sms_outbox WHERE user_id = ? AND body LIKE 'KrishiManas:%'",
          )
          .pluck()
          .get(userId) > 0,
      ).toBe(true);
    }
    const external =
      env.ctx.db.prepare('SELECT body FROM sms_outbox').pluck().all().join(' ') +
      JSON.stringify(notes(id));
    expect(external).not.toMatch(/well-?being|safety|suicid/i);
  });

  it('serves notifications with read state', async () => {
    const { c, m, id } = await setup();
    await submit(c, URGENT_ANSWERS);
    const list = (await m.get('/api/notifications')).body;
    expect(list.unread).toBeGreaterThan(0);
    const first = list.notifications[0];
    expect((await m.post(`/api/notifications/${first.id}/read`)).status).toBe(204);
    expect((await m.post('/api/notifications/read-all')).status).toBe(204);
    expect((await m.get('/api/notifications')).body.unread).toBe(0);
    expect((await c.post(`/api/notifications/${first.id}/read`)).status).toBe(404);
    expect(id).toBeGreaterThan(0);
  });
});

describe('state machine', () => {
  async function openCase() {
    const s = await setup();
    await submit(s.c, URGENT_ANSWERS);
    return { ...s, caseId: cases(s.id)[0].id };
  }

  it('moves forward with required notes and records every transition', async () => {
    const { m, caseId } = await openCase();
    expect((await m.post(`/api/cases/${caseId}/acknowledge`)).body.status).toBe('acknowledged');
    expect((await m.post(`/api/cases/${caseId}/contacted`, {})).body.status).toBe('contacted');
    const noNote = await m.post(`/api/cases/${caseId}/visited`, {});
    expect(noNote.status).toBe(400);
    expect(
      (await m.post(`/api/cases/${caseId}/visited`, { note: 'Met at the farm' })).body.status,
    ).toBe('visited');
    expect((await m.post(`/api/cases/${caseId}/resolve`, {})).status).toBe(400);
    expect((await m.post(`/api/cases/${caseId}/resolve`, { note: 'Sorted' })).body.status).toBe(
      'resolved',
    );
    expect(events(caseId)).toEqual(['opened', 'acknowledged', 'contacted', 'visited', 'resolved']);
    expect((await m.post(`/api/cases/${caseId}/contacted`, {})).status).toBe(409);
  });

  it('refuses to go backwards or repeat and requires a note to skip ahead', async () => {
    const { m, caseId } = await openCase();
    const skip = await m.post(`/api/cases/${caseId}/contacted`, {});
    expect(skip.status).toBe(400);
    expect(
      (await m.post(`/api/cases/${caseId}/contacted`, { note: 'Called straight away' })).body
        .status,
    ).toBe('contacted');
    expect(events(caseId)).toContain('skipped_ahead');
    const row = env.ctx.db
      .prepare('SELECT acknowledged_at, contacted_at FROM cases WHERE id = ?')
      .get(caseId);
    expect(row.acknowledged_at).not.toBeNull();
    expect(row.contacted_at).not.toBeNull();
    expect((await m.post(`/api/cases/${caseId}/acknowledge`)).status).toBe(409);
  });

  it('lets an admin acknowledge and close with a note', async () => {
    const { caseId } = await openCase();
    const admin = await client(env.app);
    await admin.login('admin0@example.test', 'admin-password-1');
    expect((await admin.post(`/api/admin/cases/${caseId}/acknowledge`)).status).toBe(200);
    expect((await admin.post(`/api/admin/cases/${caseId}/close`, {})).status).toBe(400);
    const closed = await admin.post(`/api/admin/cases/${caseId}/close`, {
      note: 'Duplicate of another case',
    });
    expect(closed.body.status).toBe('resolved');
    const row = env.ctx.db.prepare('SELECT * FROM cases WHERE id = ?').get(caseId);
    expect(row.closed_by_admin).toBe(1);
    expect((await admin.post(`/api/admin/cases/${caseId}/close`, { note: 'again' })).status).toBe(
      409,
    );
  });

  it('hides a case from other Mitras and shows farmers only a simple status', async () => {
    const { c, caseId } = await openCase();
    const other = await mitraClient(env.app, addMitra(env.ctx, 'beed'));
    expect((await other.get(`/api/cases/${caseId}`)).status).toBe(404);
    expect((await other.get('/api/cases')).body.total).toBe(0);
    expect((await c.get(`/api/cases/${caseId}`)).status).toBe(403);
    const detail = (
      await (
        await mitraClient(env.app, {
          email: env.ctx.db
            .prepare(
              "SELECT identifier FROM credentials WHERE identifier LIKE 'mitra%' ORDER BY user_id LIMIT 1",
            )
            .pluck()
            .get(),
          password: 'mitra-password-1',
        })
      ).get(`/api/cases/${caseId}`)
    ).body.case;
    expect(detail.events[0].kind).toBe('opened');
  });
});

describe('escalation job', () => {
  it('escalates after 15 minutes, then reminds each window up to three times', async () => {
    const { c, id, adminIds } = await setup();
    await submit(c, URGENT_ANSWERS);
    const caseId = cases(id)[0].id;
    const adminEscalations = () =>
      env.ctx.db
        .prepare("SELECT COUNT(*) FROM notifications WHERE user_id = ? AND kind = 'escalation'")
        .pluck()
        .get(adminIds[0]);
    env.clock.advanceMinutes(14);
    expect(runEscalation(env.ctx)).toEqual({ escalated: 0, reminded: 0, stalled: 0 });
    env.clock.advanceMinutes(1);
    expect(runEscalation(env.ctx).escalated).toBe(1);
    expect(adminEscalations()).toBe(1);
    for (let i = 1; i <= 3; i += 1) {
      env.clock.advanceMinutes(15);
      expect(runEscalation(env.ctx).reminded).toBe(1);
      expect(adminEscalations()).toBe(1 + i);
    }
    env.clock.advanceMinutes(15);
    expect(runEscalation(env.ctx)).toEqual({ escalated: 0, reminded: 0, stalled: 0 });
    env.clock.advanceMinutes(60);
    runEscalation(env.ctx);
    expect(adminEscalations()).toBe(4);
    expect(events(caseId).filter((k) => k === 'reminder')).toHaveLength(3);
  });

  it('uses a 10 minute window for SOS and stops once acknowledged', async () => {
    const { c, m, id } = await setup();
    await c.post('/api/farmers/me/sos');
    env.clock.advanceMinutes(9);
    expect(runEscalation(env.ctx).escalated).toBe(0);
    env.clock.advanceMinutes(1);
    expect(runEscalation(env.ctx).escalated).toBe(1);
    await m.post(`/api/cases/${cases(id)[0].id}/acknowledge`);
    env.clock.advanceMinutes(60);
    expect(runEscalation(env.ctx).reminded).toBe(0);
  });

  it('re-escalates a needs_reack case on its fresh deadline', async () => {
    const { c, m, id } = await setup();
    await submit(c, URGENT_ANSWERS);
    await m.post(`/api/cases/${cases(id)[0].id}/acknowledge`);
    env.clock.advanceMinutes(5);
    await c.post('/api/farmers/me/sos');
    env.clock.advanceMinutes(10);
    expect(runEscalation(env.ctx).escalated).toBe(1);
  });

  it('flags a case stalled when there is no contact within the contact window', async () => {
    const { c, m, id, adminIds } = await setup();
    await submit(c, URGENT_ANSWERS);
    await m.post(`/api/cases/${cases(id)[0].id}/acknowledge`);
    env.clock.advanceMinutes(119);
    expect(runEscalation(env.ctx).stalled).toBe(0);
    env.clock.advanceMinutes(1);
    expect(runEscalation(env.ctx).stalled).toBe(1);
    expect(cases(id)[0].stalled_at).not.toBeNull();
    expect(notes(adminIds[0]).some((n) => n.kind === 'stalled')).toBe(true);
    expect(runEscalation(env.ctx).stalled).toBe(0);
  });

  it('reads its windows from settings', async () => {
    const { c, id } = await setup();
    const admin = await client(env.app);
    await admin.login('admin0@example.test', 'admin-password-1');
    await admin.put('/api/admin/settings', { 'escalation.ackMinutes': 5 });
    await submit(c, URGENT_ANSWERS);
    expect(cases(id)[0].ack_deadline).toBe('2026-06-01T09:05:00.000Z');
  });
});

describe('no Mitra or Mitra off duty', () => {
  it('alerts every admin at once and keeps reminding', async () => {
    env = makeApp();
    const adminA = addAdmin(env.ctx, 'a@example.test');
    const adminB = addAdmin(env.ctx, 'b@example.test');
    const { c, id } = await registerFarmer(env.app, env.ctx, 'beed');
    await submit(c, URGENT_ANSWERS);
    const row = cases(id)[0];
    expect(row).toMatchObject({ mitra_id: null, no_mitra: 1 });
    expect(row.escalated_at).not.toBeNull();
    for (const admin of [adminA, adminB]) {
      expect(notes(admin).some((n) => n.title === 'Case without an available Mitra')).toBe(true);
    }
    env.clock.advanceMinutes(15);
    expect(runEscalation(env.ctx).reminded).toBe(1);
    const list = await (await client(env.app)).get('/api/cases');
    expect(list.status).toBe(401);
    const admin = await client(env.app);
    await admin.login('a@example.test', 'admin-password-1');
    expect((await admin.post(`/api/admin/cases/${row.id}/acknowledge`)).status).toBe(200);
    expect(cases(id)[0]).toMatchObject({ status: 'acknowledged', ack_deadline: null });
  });

  it('treats an off-duty Mitra the same, and alerts admins when a Mitra goes off duty', async () => {
    const { c, m, id, adminIds } = await setup();
    await submit(c, URGENT_ANSWERS);
    expect(cases(id)[0].no_mitra).toBe(0);
    expect((await m.patch('/api/mitras/me', { onDuty: false })).status).toBe(200);
    expect(cases(id)[0]).toMatchObject({ no_mitra: 1 });
    expect(notes(adminIds[0]).some((n) => n.title === 'Mitra went off duty with open cases')).toBe(
      true,
    );
    const second = await registerFarmer(env.app, env.ctx, 'beed');
    await submit(second.c, URGENT_ANSWERS);
    expect(cases(second.id)[0].no_mitra).toBe(1);
  });
});

describe('reassignment and Mitra approval', () => {
  it('moves the farmer and open case to a new Mitra and removes the old Mitra access at once', async () => {
    const { c, id, m, mitra, adminIds } = await setup();
    const next = addMitra(env.ctx, 'beed');
    await submit(c, URGENT_ANSWERS);
    const caseId = cases(id)[0].id;
    await m.post(`/api/cases/${caseId}/acknowledge`);
    expect((await m.get(`/api/mitras/me/farmers/${id}`)).status).toBe(200);
    const req = await c.post('/api/farmers/me/reassignment-requests', { reason: 'Too far away' });
    expect(req.status).toBe(201);
    expect(
      (await c.post('/api/farmers/me/reassignment-requests', { reason: 'Again please' })).body
        .created,
    ).toBe(false);
    const admin = await client(env.app);
    await admin.login('admin0@example.test', 'admin-password-1');
    const pending = (await admin.get('/api/admin/reassignments?status=pending')).body.requests;
    expect(pending).toHaveLength(1);
    const approved = await admin.post(`/api/admin/reassignments/${pending[0].id}/approve`, {
      mitraId: next.id,
    });
    expect(approved.status).toBe(200);
    expect((await m.get(`/api/mitras/me/farmers/${id}`)).status).toBe(403);
    expect((await m.get(`/api/cases/${caseId}`)).status).toBe(404);
    expect((await m.get('/api/mitras/me/farmers')).body.total).toBe(0);
    const n = await mitraClient(env.app, next);
    expect((await n.get(`/api/mitras/me/farmers/${id}`)).status).toBe(200);
    const row = cases(id)[0];
    expect(row).toMatchObject({ status: 'open', mitra_id: next.id, acknowledged_at: null });
    expect(events(caseId)).toEqual(['opened', 'acknowledged', 'reassigned']);
    expect(notes(mitra.id).some((x) => x.kind === 'farmer_removed')).toBe(true);
    expect(notes(next.id).some((x) => x.kind === 'new_farmer')).toBe(true);
    expect(notes(id).some((x) => x.kind === 'mitra_changed')).toBe(true);
    expect(
      env.ctx.db.prepare('SELECT COUNT(*) FROM assignments WHERE farmer_id = ?').pluck().get(id),
    ).toBe(2);
    expect(adminIds.length).toBe(1);
    expect((await admin.post(`/api/admin/reassignments/${pending[0].id}/approve`, {})).status).toBe(
      409,
    );
  });

  it('rejects a request with a note and refuses when no other Mitra exists', async () => {
    const { c } = await setup();
    await c.post('/api/farmers/me/reassignment-requests', { reason: 'Prefer someone else' });
    const admin = await client(env.app);
    await admin.login('admin0@example.test', 'admin-password-1');
    const id = (await admin.get('/api/admin/reassignments')).body.requests[0].id;
    expect((await admin.post(`/api/admin/reassignments/${id}/approve`, {})).status).toBe(409);
    expect((await admin.post(`/api/admin/reassignments/${id}/reject`, {})).status).toBe(400);
    expect(
      (await admin.post(`/api/admin/reassignments/${id}/reject`, { note: 'Only one Mitra here' }))
        .status,
    ).toBe(204);
  });

  it('assigns only approved Mitras and hands waiting farmers over on approval', async () => {
    env = makeApp();
    const admin = await adminClient(env.app, env.ctx);
    const pending = addMitra(env.ctx, 'beed', { approved: false });
    const { id } = await registerFarmer(env.app, env.ctx, 'beed');
    expect(
      env.ctx.db.prepare('SELECT COUNT(*) FROM assignments WHERE farmer_id = ?').pluck().get(id),
    ).toBe(0);
    expect((await admin.post(`/api/admin/mitras/${pending.id}/approve`)).status).toBe(204);
    const row = env.ctx.db
      .prepare('SELECT mitra_id FROM assignments WHERE farmer_id = ? AND ended_at IS NULL')
      .get(id);
    expect(row.mitra_id).toBe(pending.id);
    const approvedClient = await mitraClient(env.app, pending);
    expect((await approvedClient.get('/api/mitras/me')).body.mitra.approval).toBe('approved');
    const rejected = addMitra(env.ctx, 'ashti', { approved: false });
    expect(
      (
        await admin.post(`/api/admin/mitras/${rejected.id}/reject`, {
          note: 'Incomplete application',
        })
      ).status,
    ).toBe(204);
    expect((await (await client(env.app)).login(rejected.email, rejected.password)).status).toBe(
      403,
    );
  });
});

describe('messages', () => {
  it('limits visibility, blocks staff wording that mentions wellbeing and notifies the other side', async () => {
    const { c, m, id } = await setup();
    await submit(c, URGENT_ANSWERS);
    const caseId = cases(id)[0].id;
    expect(
      (await m.post(`/api/cases/${caseId}/messages`, { body: 'I will call you today' })).status,
    ).toBe(201);
    expect(
      (
        await m.post(`/api/cases/${caseId}/messages`, {
          body: 'Internal: check wellbeing answers',
          visibleToFarmer: false,
        })
      ).status,
    ).toBe(201);
    expect(
      (await m.post(`/api/cases/${caseId}/messages`, { body: 'Your wellbeing score is low' }))
        .status,
    ).toBe(400);
    expect(
      (await c.post(`/api/cases/${caseId}/messages`, { body: 'Thank you, I am home after 5' }))
        .status,
    ).toBe(201);
    const farmerView = (await c.get(`/api/cases/${caseId}/messages`)).body.messages;
    expect(farmerView.map((x) => x.body)).toEqual([
      'I will call you today',
      'Thank you, I am home after 5',
    ]);
    expect((await m.get(`/api/cases/${caseId}/messages`)).body.messages).toHaveLength(3);
    const stranger = await registerFarmer(env.app, env.ctx, 'beed');
    expect((await stranger.c.get(`/api/cases/${caseId}/messages`)).status).toBe(404);
    expect(notes(id).some((n) => n.kind === 'message')).toBe(true);
  });
});
