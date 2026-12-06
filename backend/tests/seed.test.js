import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createDatabase } from '../src/db/index.js';
import { createContext } from '../src/lib/context.js';
import { DEMO_ADMIN_EMAIL, DEMO_PASSWORD, DEMO_PIN, seedDatabase } from '../src/db/seed/index.js';
import { client } from './helpers.js';

const NOW = new Date('2026-06-01T09:00:00Z');
const seeded = () => {
  const db = createDatabase(':memory:');
  seedDatabase(db, { now: NOW });
  return db;
};
const dump = (db) =>
  ['farmers', 'checkins', 'scores', 'cases', 'case_events', 'notifications', 'messages']
    .map((t) =>
      db
        .prepare(`SELECT * FROM ${t} ORDER BY 1`)
        .all()
        .map((r) => JSON.stringify(r))
        .join('\n'),
    )
    .join('\n');

describe('seed', () => {
  const db = seeded();

  it('loads the documented counts', () => {
    const count = (t) => db.prepare(`SELECT COUNT(*) FROM ${t}`).pluck().get();
    expect(count('taluks')).toBe(11);
    expect(count('mitras')).toBe(10);
    expect(count('farmers')).toBe(120);
    expect(db.prepare("SELECT COUNT(*) FROM mitras WHERE approval = 'pending'").pluck().get()).toBe(
      1,
    );
    expect(db.prepare('SELECT COUNT(*) FROM mitras WHERE on_duty = 0').pluck().get()).toBe(1);
    expect(db.prepare("SELECT COUNT(*) FROM users WHERE role = 'admin'").pluck().get()).toBe(1);
    expect(count('checkins')).toBeGreaterThan(400);
  });

  it('uses only obviously fake people', () => {
    const names = db.prepare("SELECT name FROM users WHERE role = 'farmer'").pluck().all();
    expect(names.every((n) => /^Sample Farmer \d{3}$/.test(n))).toBe(true);
    const phones = db
      .prepare("SELECT identifier FROM credentials WHERE kind = 'phone'")
      .pluck()
      .all();
    expect(phones.every((p) => p.startsWith('555'))).toBe(true);
  });

  it('has cases in every state and flavour', () => {
    const one = (sql) => db.prepare(sql).pluck().get();
    for (const status of ['open', 'acknowledged', 'contacted', 'visited', 'resolved']) {
      expect(one(`SELECT COUNT(*) FROM cases WHERE status = '${status}'`), status).toBeGreaterThan(
        0,
      );
    }
    expect(one('SELECT COUNT(*) FROM cases WHERE escalated_at IS NOT NULL')).toBeGreaterThan(0);
    expect(one('SELECT COUNT(*) FROM cases WHERE stalled_at IS NOT NULL')).toBeGreaterThan(0);
    expect(one('SELECT COUNT(*) FROM cases WHERE closed_by_admin = 1')).toBeGreaterThan(0);
    expect(one("SELECT COUNT(*) FROM cases WHERE trigger = 'sos'")).toBeGreaterThan(0);
    expect(one("SELECT COUNT(*) FROM cases WHERE trigger = 'safety'")).toBeGreaterThan(0);
    expect(
      one("SELECT COUNT(*) FROM reassignment_requests WHERE status = 'pending'"),
    ).toBeGreaterThan(0);
  });

  it('never has two open cases for one farmer', () => {
    const dupes = db
      .prepare(
        "SELECT farmer_id FROM cases WHERE status <> 'resolved' GROUP BY farmer_id HAVING COUNT(*) > 1",
      )
      .all();
    expect(dupes).toEqual([]);
  });

  it('is idempotent', () => {
    const before = dump(db);
    expect(seedDatabase(db, { now: NOW }).skipped).toBe(true);
    expect(dump(db)).toBe(before);
  });

  it('is deterministic', () => {
    expect(dump(seeded())).toBe(dump(db));
  });

  it('lets the demo accounts sign in', async () => {
    const ctx = createContext({ db, config: { bcryptRounds: 4, loginLimit: 1000 } });
    const app = createApp({ ctx });
    const admin = await client(app);
    expect((await admin.login(DEMO_ADMIN_EMAIL, DEMO_PASSWORD)).status).toBe(200);
    const mitra = await client(app);
    expect((await mitra.login('mitra01@example.test', DEMO_PASSWORD)).status).toBe(200);
    const farmer = await client(app);
    expect((await farmer.login('5550000001', DEMO_PIN)).status).toBe(200);
  });
});
