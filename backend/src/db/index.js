import { readdirSync, readFileSync } from 'node:fs';
import Database from 'better-sqlite3';
import talukData from '../config/taluks.json' with { type: 'json' };
import schemeData from '../config/schemes.json' with { type: 'json' };

const MIGRATIONS_DIR = new URL('./migrations/', import.meta.url);

/** Opens a SQLite file (or ':memory:') with WAL and foreign keys on. */
export function openDatabase(file = ':memory:') {
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  return db;
}

/**
 * Applies every migration file not yet recorded. Safe to run repeatedly.
 * @returns {string[]} names of the migrations applied by this call
 */
export function migrate(db) {
  db.exec(
    'CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)',
  );
  const done = new Set(db.prepare('SELECT name FROM schema_migrations').pluck().all());
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((name) => name.endsWith('.sql'))
    .sort();
  const applied = [];
  for (const name of files) {
    if (done.has(name)) continue;
    const sql = readFileSync(new URL(name, MIGRATIONS_DIR), 'utf8');
    db.transaction(() => {
      db.exec(sql);
      db.prepare('INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)').run(
        name,
        new Date().toISOString(),
      );
    })();
    applied.push(name);
  }
  return applied;
}

/** Loads the taluks and sample schemes from the data files. Idempotent; never touches weather advisories. */
export function ensureReferenceData(db) {
  const upsertTaluk = db.prepare(
    `INSERT INTO taluks (slug, name, lat, lng, approximate, centroid_source) VALUES (?, ?, ?, ?, 1, ?)
     ON CONFLICT (slug) DO UPDATE SET name = excluded.name, lat = excluded.lat, lng = excluded.lng,
       centroid_source = excluded.centroid_source`,
  );
  const upsertScheme = db.prepare(
    `INSERT INTO schemes (slug, name_en, name_hi, summary_en, summary_hi, rules_json) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (slug) DO UPDATE SET name_en = excluded.name_en, name_hi = excluded.name_hi,
       summary_en = excluded.summary_en, summary_hi = excluded.summary_hi, rules_json = excluded.rules_json`,
  );
  db.transaction(() => {
    for (const t of talukData.taluks) upsertTaluk.run(t.slug, t.name, t.lat, t.lng, t.source);
    const ids = new Map(
      db
        .prepare('SELECT slug, id FROM taluks')
        .all()
        .map((r) => [r.slug, r.id]),
    );
    const link = db.prepare(
      'INSERT OR IGNORE INTO taluk_adjacency (taluk_id, neighbour_id) VALUES (?, ?)',
    );
    for (const t of talukData.taluks) {
      for (const other of t.adjacent) {
        link.run(ids.get(t.slug), ids.get(other));
        link.run(ids.get(other), ids.get(t.slug));
      }
    }
    for (const s of schemeData.schemes) {
      upsertScheme.run(
        s.slug,
        s.name_en,
        s.name_hi,
        s.summary_en,
        s.summary_hi,
        JSON.stringify(s.rules),
      );
    }
  })();
}

/** Opens, migrates and loads reference data. */
export function createDatabase(file = ':memory:') {
  const db = openDatabase(file);
  migrate(db);
  ensureReferenceData(db);
  return db;
}
