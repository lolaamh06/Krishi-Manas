import { DEFAULT_SETTINGS } from './context.js';

export function getSetting(ctx, key) {
  const row = ctx.db.prepare('SELECT value_json FROM settings WHERE key = ?').get(key);
  return row ? JSON.parse(row.value_json) : (DEFAULT_SETTINGS[key] ?? null);
}

export function setSetting(ctx, key, value, actorId) {
  ctx.db
    .prepare(
      `INSERT INTO settings (key, value_json, updated_by, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT (key) DO UPDATE SET value_json = excluded.value_json, updated_by = excluded.updated_by,
         updated_at = excluded.updated_at`,
    )
    .run(key, JSON.stringify(value), actorId ?? null, ctx.now());
}

export function allSettings(ctx) {
  const stored = Object.fromEntries(
    ctx.db
      .prepare('SELECT key, value_json FROM settings')
      .all()
      .map((row) => [row.key, JSON.parse(row.value_json)]),
  );
  return { ...DEFAULT_SETTINGS, ...stored };
}
