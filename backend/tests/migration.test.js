import { describe, expect, it } from 'vitest';
import { createDatabase, migrate } from '../src/db/index.js';

describe('migrations', () => {
  it('reaches the latest version on a fresh database and is a no-op the second time', () => {
    const db = createDatabase(':memory:');
    const versions = db.prepare('SELECT * FROM schema_migrations ORDER BY 1').all();
    expect(versions.length).toBeGreaterThan(0);
    const tables = () =>
      db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").pluck().all();
    const before = tables();
    migrate(db);
    expect(db.prepare('SELECT * FROM schema_migrations ORDER BY 1').all()).toEqual(versions);
    expect(tables()).toEqual(before);
  });

  it('enables foreign keys', () => {
    const db = createDatabase(':memory:');
    expect(db.pragma('foreign_keys', { simple: true })).toBe(1);
  });
});
