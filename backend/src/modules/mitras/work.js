import { audit } from '../../lib/audit.js';
import { badRequest, notFound } from '../../lib/http.js';
import { assertAssigned } from '../checkins/service.js';

export function listChecklist(ctx) {
  return ctx.db.prepare('SELECT id, label FROM checklist_items ORDER BY sort').all();
}

export function listTasks(ctx, mitraId, { includeDone = false } = {}) {
  return ctx.db
    .prepare(
      `SELECT t.id, t.title, t.due_at AS dueAt, t.done_at AS doneAt, t.farmer_id AS farmerId, u.name AS farmerName
       FROM mitra_tasks t LEFT JOIN users u ON u.id = t.farmer_id
       WHERE t.mitra_id = ? AND (? = 1 OR t.done_at IS NULL) ORDER BY t.done_at IS NOT NULL, t.due_at, t.id`,
    )
    .all(mitraId, includeDone ? 1 : 0);
}

export function createTask(ctx, mitraId, { title, dueAt, farmerId }) {
  if (farmerId) assertAssigned(ctx, mitraId, farmerId);
  const id = ctx.db
    .prepare(
      'INSERT INTO mitra_tasks (mitra_id, farmer_id, title, due_at, created_at) VALUES (?, ?, ?, ?, ?)',
    )
    .run(mitraId, farmerId ?? null, title, dueAt ?? null, ctx.now()).lastInsertRowid;
  return { id: Number(id) };
}

export function updateTask(ctx, mitraId, taskId, { title, dueAt, done }) {
  const row = ctx.db
    .prepare('SELECT * FROM mitra_tasks WHERE id = ? AND mitra_id = ?')
    .get(taskId, mitraId);
  if (!row) throw notFound();
  ctx.db
    .prepare('UPDATE mitra_tasks SET title = ?, due_at = ?, done_at = ? WHERE id = ?')
    .run(
      title ?? row.title,
      dueAt === undefined ? row.due_at : dueAt,
      done === undefined ? row.done_at : done ? (row.done_at ?? ctx.now()) : null,
      taskId,
    );
}

export function recordVisit(ctx, mitraId, farmerId, { outcome, notes, checklist = [], caseId }) {
  assertAssigned(ctx, mitraId, farmerId);
  const known = new Set(ctx.db.prepare('SELECT id FROM checklist_items').pluck().all());
  if (checklist.some((entry) => !known.has(entry.id))) throw badRequest('Unknown checklist item');
  if (caseId) {
    const own = ctx.db
      .prepare('SELECT 1 FROM cases WHERE id = ? AND farmer_id = ?')
      .get(caseId, farmerId);
    if (!own) throw badRequest('That case does not belong to this farmer');
  }
  const id = ctx.db
    .prepare(
      `INSERT INTO visits (mitra_id, farmer_id, case_id, visited_at, outcome, notes, checklist_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      mitraId,
      farmerId,
      caseId ?? null,
      ctx.now(),
      outcome,
      notes,
      JSON.stringify(checklist),
    ).lastInsertRowid;
  audit(ctx, mitraId, 'visit.recorded', 'visit', Number(id));
  return { id: Number(id) };
}

export function listVisits(ctx, { mitraId = null, farmerId = null } = {}) {
  return ctx.db
    .prepare(
      `SELECT v.id, v.farmer_id AS farmerId, f.name AS farmerName, v.mitra_id AS mitraId, v.case_id AS caseId,
         v.visited_at AS visitedAt, v.outcome, v.notes, v.checklist_json AS checklistJson
       FROM visits v JOIN users f ON f.id = v.farmer_id
       WHERE (? IS NULL OR EXISTS (SELECT 1 FROM assignments a
                WHERE a.farmer_id = v.farmer_id AND a.mitra_id = ? AND a.ended_at IS NULL))
         AND (? IS NULL OR v.farmer_id = ?) ORDER BY v.id DESC LIMIT 200`,
    )
    .all(mitraId, mitraId, farmerId, farmerId)
    .map(({ checklistJson, ...row }) => ({ ...row, checklist: JSON.parse(checklistJson) }));
}
