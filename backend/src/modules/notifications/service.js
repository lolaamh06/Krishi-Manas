import { assertExternalSafe } from '../../lib/wording.js';
import { badRequest, notFound } from '../../lib/http.js';

/**
 * Creates an in-app notification, pushes it to the user's open streams and, when `sms` is given, writes a stub
 * SMS to the outbox (nothing is sent). Farmer-facing text and every SMS are checked by the wording guard.
 */
export function notify(ctx, userId, { kind, title, body, caseId = null, sms = null }) {
  const user = ctx.db.prepare('SELECT role FROM users WHERE id = ?').get(userId);
  if (!user) return null;
  if (user.role === 'farmer') {
    assertExternalSafe(title);
    assertExternalSafe(body);
  }
  const created = ctx.now();
  const id = ctx.db
    .prepare(
      'INSERT INTO notifications (user_id, kind, title, body, case_id, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    )
    .run(userId, kind, title, body, caseId, created).lastInsertRowid;
  if (sms) {
    assertExternalSafe(sms);
    const phone = ctx.db
      .prepare(
        `SELECT COALESCE((SELECT phone FROM farmers WHERE user_id = ?), (SELECT phone FROM mitras WHERE user_id = ?)) p`,
      )
      .get(userId, userId).p;
    ctx.db
      .prepare('INSERT INTO sms_outbox (user_id, to_phone, body, created_at) VALUES (?, ?, ?, ?)')
      .run(userId, phone, sms, created);
  }
  const row = {
    id: Number(id),
    kind,
    title,
    body,
    case_id: caseId,
    created_at: created,
    read_at: null,
  };
  ctx.bus.emit(`user:${userId}`, row);
  return row;
}

export const adminIds = (ctx) =>
  ctx.db.prepare("SELECT id FROM users WHERE role = 'admin' AND status = 'active'").pluck().all();

export function notifyAdmins(ctx, payload) {
  return adminIds(ctx).map((id) => notify(ctx, id, payload));
}

export function listNotifications(ctx, userId, { unreadOnly = false, limit = 50, before } = {}) {
  const rows = ctx.db
    .prepare(
      `SELECT id, kind, title, body, case_id, created_at, read_at FROM notifications
       WHERE user_id = @userId AND (@unread = 0 OR read_at IS NULL) AND (@before IS NULL OR id < @before)
       ORDER BY id DESC LIMIT @limit`,
    )
    .all({ userId, unread: unreadOnly ? 1 : 0, before: before ?? null, limit });
  const unread = ctx.db
    .prepare('SELECT COUNT(*) FROM notifications WHERE user_id = ? AND read_at IS NULL')
    .pluck()
    .get(userId);
  return { notifications: rows, unread };
}

export function markRead(ctx, userId, id) {
  const result = ctx.db
    .prepare('UPDATE notifications SET read_at = COALESCE(read_at, ?) WHERE id = ? AND user_id = ?')
    .run(ctx.now(), id, userId);
  if (result.changes === 0) throw notFound();
}

export function markAllRead(ctx, userId) {
  ctx.db
    .prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL')
    .run(ctx.now(), userId);
}

export function eventsAfter(ctx, userId, afterId) {
  if (!Number.isInteger(afterId) || afterId < 0) throw badRequest('Invalid last event id');
  return ctx.db
    .prepare(
      `SELECT id, kind, title, body, case_id, created_at, read_at FROM notifications
       WHERE user_id = ? AND id > ? ORDER BY id LIMIT 200`,
    )
    .all(userId, afterId);
}
