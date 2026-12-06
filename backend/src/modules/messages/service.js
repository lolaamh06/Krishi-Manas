import { badRequest, notFound } from '../../lib/http.js';
import { isExternalSafe } from '../../lib/wording.js';
import { assertCaseAccess } from '../cases/service.js';
import { notify, notifyAdmins } from '../notifications/service.js';

function loadCase(ctx, user, caseId) {
  const row = ctx.db.prepare('SELECT * FROM cases WHERE id = ?').get(caseId);
  if (!row) throw notFound();
  assertCaseAccess(ctx, user, row);
  return row;
}

export function listMessages(ctx, user, caseId) {
  loadCase(ctx, user, caseId);
  return ctx.db
    .prepare(
      `SELECT m.id, m.sender_id AS senderId, u.name AS senderName, m.sender_role AS senderRole, m.body,
         m.visible_to_farmer AS visibleToFarmer, m.at
       FROM messages m JOIN users u ON u.id = m.sender_id
       WHERE m.case_id = ? AND (? <> 'farmer' OR m.visible_to_farmer = 1) ORDER BY m.id`,
    )
    .all(caseId, user.role)
    .map((row) => ({ ...row, visibleToFarmer: Boolean(row.visibleToFarmer) }));
}

export function postMessage(ctx, user, caseId, { body, visibleToFarmer = true }) {
  const row = loadCase(ctx, user, caseId);
  const visible = user.role === 'farmer' ? true : visibleToFarmer;
  if (visible && user.role !== 'farmer' && !isExternalSafe(body)) {
    throw badRequest('A message the farmer can see must not mention wellbeing or safety');
  }
  const id = Number(
    ctx.db
      .prepare(
        'INSERT INTO messages (case_id, sender_id, sender_role, body, visible_to_farmer, at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(caseId, user.id, user.role, body, visible ? 1 : 0, ctx.now()).lastInsertRowid,
  );
  const mitraId = ctx.db
    .prepare('SELECT mitra_id FROM assignments WHERE farmer_id = ? AND ended_at IS NULL')
    .pluck()
    .get(row.farmer_id);
  const note = {
    kind: 'message',
    title: 'New message',
    body: 'You have a new message about a case.',
    caseId,
  };
  if (user.role === 'farmer') {
    if (mitraId) notify(ctx, mitraId, note);
    notifyAdmins(ctx, note);
  } else if (visible) {
    notify(ctx, row.farmer_id, note);
    if (user.role === 'admin' && mitraId) notify(ctx, mitraId, note);
  }
  return { id };
}
