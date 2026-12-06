import { afterEach, describe, expect, it } from 'vitest';
import { addAdmin, addMitra, makeApp, registerFarmer } from './helpers.js';

let env;
afterEach(() => env?.cleanup());

const mitraOf = (ctx, farmerId) =>
  ctx.db
    .prepare(
      'SELECT mitra_id, out_of_taluk FROM assignments WHERE farmer_id = ? AND ended_at IS NULL',
    )
    .get(farmerId);

describe('assignment at registration', () => {
  it('uses a Mitra from the same taluk', async () => {
    env = makeApp();
    const mitra = addMitra(env.ctx, 'beed');
    addMitra(env.ctx, 'ashti');
    const { id } = await registerFarmer(env.app, env.ctx, 'beed');
    expect(mitraOf(env.ctx, id)).toEqual({ mitra_id: mitra.id, out_of_taluk: 0 });
  });

  it('prefers the Mitra with fewer farmers when open cases are equal', async () => {
    env = makeApp();
    const a = addMitra(env.ctx, 'beed');
    const b = addMitra(env.ctx, 'beed');
    const first = await registerFarmer(env.app, env.ctx, 'beed');
    const second = await registerFarmer(env.app, env.ctx, 'beed');
    expect(mitraOf(env.ctx, first.id).mitra_id).toBe(a.id);
    expect(mitraOf(env.ctx, second.id).mitra_id).toBe(b.id);
  });

  it('skips a Mitra whose capacity is full', async () => {
    env = makeApp();
    const small = addMitra(env.ctx, 'beed', { capacity: 1 });
    const other = addMitra(env.ctx, 'beed');
    const first = await registerFarmer(env.app, env.ctx, 'beed');
    const second = await registerFarmer(env.app, env.ctx, 'beed');
    expect(mitraOf(env.ctx, first.id).mitra_id).toBe(small.id);
    expect(mitraOf(env.ctx, second.id).mitra_id).toBe(other.id);
  });

  it('skips off-duty, inactive and unapproved Mitras and uses the nearest taluk, flagged', async () => {
    env = makeApp();
    addMitra(env.ctx, 'beed', { onDuty: false });
    addMitra(env.ctx, 'beed', { active: false });
    addMitra(env.ctx, 'beed', { approved: false });
    const near = addMitra(env.ctx, 'ashti');
    addMitra(env.ctx, 'ambajogai');
    const { id } = await registerFarmer(env.app, env.ctx, 'beed');
    expect(mitraOf(env.ctx, id)).toEqual({ mitra_id: near.id, out_of_taluk: 1 });
  });

  it('leaves the farmer unassigned and notifies every admin when nobody is available', async () => {
    env = makeApp();
    const adminA = addAdmin(env.ctx, 'a@example.test');
    const adminB = addAdmin(env.ctx, 'b@example.test');
    const { id, res } = await registerFarmer(env.app, env.ctx, 'beed');
    expect(res.body.mitra).toBeNull();
    expect(mitraOf(env.ctx, id)).toBeUndefined();
    for (const admin of [adminA, adminB]) {
      const kinds = env.ctx.db
        .prepare('SELECT kind FROM notifications WHERE user_id = ?')
        .pluck()
        .all(admin);
      expect(kinds).toContain('unassigned_farmer');
    }
  });

  it('notifies the assigned Mitra', async () => {
    env = makeApp();
    const mitra = addMitra(env.ctx, 'beed');
    await registerFarmer(env.app, env.ctx, 'beed');
    const kinds = env.ctx.db
      .prepare('SELECT kind FROM notifications WHERE user_id = ?')
      .pluck()
      .all(mitra.id);
    expect(kinds).toEqual(['new_farmer']);
    expect(
      env.ctx.db.prepare('SELECT COUNT(*) FROM sms_outbox WHERE user_id = ?').pluck().get(mitra.id),
    ).toBe(1);
  });
});
