import { audit } from '../../lib/audit.js';
import { toCsv } from '../../lib/csv.js';
import { badRequest, conflict, notFound } from '../../lib/http.js';
import { allSettings, setSetting } from '../../lib/settings.js';
import { isExternalSafe } from '../../lib/wording.js';
import { resetCaseForNewMitra } from '../cases/service.js';
import { listFarmers, listMitras } from '../farmers/service.js';
import { assignFarmer, chooseMitra } from '../mitras/assignment.js';
import { loadDpiConfig } from '../checkins/scoring.js';
import { notify } from '../notifications/service.js';

/** Every setting with the scoring weights and zone limits resolved, so the form shows what is really in force. */
function effectiveSettings(ctx) {
  const dpi = loadDpiConfig(ctx);
  return { ...allSettings(ctx), 'dpi.weights': dpi.weights, 'dpi.zones': dpi.zones };
}

export function getSettings(ctx) {
  return effectiveSettings(ctx);
}

export function updateSettings(ctx, adminId, values) {
  ctx.db.transaction(() => {
    for (const [key, value] of Object.entries(values)) setSetting(ctx, key, value, adminId);
    audit(ctx, adminId, 'settings.updated', 'settings', null, { keys: Object.keys(values) });
  })();
  return effectiveSettings(ctx);
}

export function listReassignments(ctx, status) {
  return ctx.db
    .prepare(
      `SELECT r.id, r.farmer_id AS farmerId, u.name AS farmerName, r.reason, r.status, r.created_at AS createdAt,
         r.decided_at AS decidedAt, r.decision_note AS decisionNote, mu.name AS currentMitra
       FROM reassignment_requests r JOIN users u ON u.id = r.farmer_id
       LEFT JOIN assignments a ON a.farmer_id = r.farmer_id AND a.ended_at IS NULL
       LEFT JOIN users mu ON mu.id = a.mitra_id
       WHERE (? IS NULL OR r.status = ?) ORDER BY r.id DESC`,
    )
    .all(status ?? null, status ?? null);
}

/** Moves a farmer to a new Mitra now. Used by an approved request and by a direct admin reassignment. */
function reassignNow(ctx, admin, farmerId, mitraId) {
  const current = ctx.db
    .prepare('SELECT mitra_id FROM assignments WHERE farmer_id = ? AND ended_at IS NULL')
    .pluck()
    .get(farmerId);
  if (mitraId) {
    const ok = ctx.db
      .prepare(
        `SELECT 1 FROM mitras m JOIN users u ON u.id = m.user_id WHERE m.user_id = ? AND m.approval = 'approved'
         AND m.active = 1 AND u.status = 'active'`,
      )
      .get(mitraId);
    if (!ok || mitraId === current)
      throw badRequest('Choose a different, approved and active Mitra');
  } else {
    const farmerTaluk = ctx.db
      .prepare('SELECT taluk_id FROM farmers WHERE user_id = ?')
      .pluck()
      .get(farmerId);
    if (!chooseMitra(ctx.db, farmerTaluk, { excludeMitraId: current })) {
      throw conflict('no_mitra_available', 'No other Mitra is available');
    }
  }
  const choice = assignFarmer(ctx, farmerId, 'reassignment', {
    excludeMitraId: current,
    mitraId: mitraId ?? null,
  });
  if (!choice) throw conflict('no_mitra_available', 'No other Mitra is available');
  resetCaseForNewMitra(ctx, farmerId, choice.mitraId, admin.id);
  if (current) {
    notify(ctx, current, {
      kind: 'farmer_removed',
      title: 'Farmer reassigned',
      body: 'A farmer is no longer assigned to you.',
    });
  }
  notify(ctx, farmerId, {
    kind: 'mitra_changed',
    title: 'Your Mitra has changed',
    body: 'You have a new Mitra. You can see their details in the app.',
  });
  return choice;
}

export function approveReassignment(ctx, admin, requestId, { mitraId, note }) {
  return ctx.db.transaction(() => {
    const request = ctx.db
      .prepare('SELECT * FROM reassignment_requests WHERE id = ?')
      .get(requestId);
    if (!request) throw notFound();
    if (request.status !== 'pending')
      throw conflict('already_decided', 'This request was already decided');
    const choice = reassignNow(ctx, admin, request.farmer_id, mitraId);
    ctx.db
      .prepare(
        "UPDATE reassignment_requests SET status = 'approved', decided_by = ?, decided_at = ?, decision_note = ? WHERE id = ?",
      )
      .run(admin.id, ctx.now(), note ?? null, requestId);
    audit(ctx, admin.id, 'reassignment.approved', 'reassignment', requestId, {
      newMitraId: choice.mitraId,
    });
    return { newMitraId: choice.mitraId };
  })();
}

/** Admin moves a farmer directly, with a note, without a request. */
export function reassignFarmerDirect(ctx, admin, farmerId, { mitraId, note }) {
  return ctx.db.transaction(() => {
    const exists = ctx.db.prepare('SELECT 1 FROM farmers WHERE user_id = ?').get(farmerId);
    if (!exists) throw notFound();
    const choice = reassignNow(ctx, admin, farmerId, mitraId);
    audit(ctx, admin.id, 'farmer.reassigned', 'user', farmerId, {
      newMitraId: choice.mitraId,
      note,
    });
    return { newMitraId: choice.mitraId };
  })();
}

export function rejectReassignment(ctx, admin, requestId, note) {
  const result = ctx.db
    .prepare(
      "UPDATE reassignment_requests SET status = 'rejected', decided_by = ?, decided_at = ?, decision_note = ? WHERE id = ? AND status = 'pending'",
    )
    .run(admin.id, ctx.now(), note, requestId);
  if (result.changes === 0) {
    const exists = ctx.db
      .prepare('SELECT 1 FROM reassignment_requests WHERE id = ?')
      .get(requestId);
    if (!exists) throw notFound();
    throw conflict('already_decided', 'This request was already decided');
  }
  const farmerId = ctx.db
    .prepare('SELECT farmer_id FROM reassignment_requests WHERE id = ?')
    .pluck()
    .get(requestId);
  notify(ctx, farmerId, {
    kind: 'reassignment_decision',
    title: 'Your request was reviewed',
    body: 'Your Mitra will stay the same for now.',
  });
  audit(ctx, admin.id, 'reassignment.rejected', 'reassignment', requestId);
}

export function createBroadcast(ctx, admin, { audience, talukId, message }) {
  if (!isExternalSafe(message))
    throw badRequest('A broadcast must not mention wellbeing or safety');
  if (audience === 'taluk' && !talukId)
    throw badRequest('talukId is required for a taluk broadcast');
  return ctx.db.transaction(() => {
    const farmers = ctx.db
      .prepare(
        `SELECT f.user_id FROM farmers f JOIN users u ON u.id = f.user_id WHERE u.status = 'active'
         AND (? = 'all' OR f.taluk_id = ?) ORDER BY f.user_id`,
      )
      .pluck()
      .all(audience, talukId ?? null);
    for (const id of farmers) {
      notify(ctx, id, {
        kind: 'broadcast',
        title: 'Message from KrishiManas',
        body: message,
        sms: message,
      });
    }
    const id = ctx.db
      .prepare(
        'INSERT INTO broadcasts (admin_id, audience, taluk_id, message, recipients, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(
        admin.id,
        audience,
        audience === 'taluk' ? talukId : null,
        message,
        farmers.length,
        ctx.now(),
      ).lastInsertRowid;
    audit(ctx, admin.id, 'broadcast.sent', 'broadcast', Number(id), {
      audience,
      recipients: farmers.length,
    });
    return { id: Number(id), recipients: farmers.length };
  })();
}

export function listBroadcasts(ctx) {
  return ctx.db
    .prepare(
      `SELECT b.id, b.audience, t.name AS taluk, b.message, b.recipients, b.created_at AS createdAt
       FROM broadcasts b LEFT JOIN taluks t ON t.id = b.taluk_id ORDER BY b.id DESC LIMIT 100`,
    )
    .all();
}

/** Summary numbers for the reports page. Counts only. */
export function reportSummary(ctx) {
  const count = (sql) => ctx.db.prepare(sql).pluck().get();
  return {
    generatedAt: ctx.now(),
    farmers: count('SELECT COUNT(*) FROM farmers'),
    mitras: count("SELECT COUNT(*) FROM mitras WHERE approval = 'approved'"),
    pendingMitras: count("SELECT COUNT(*) FROM mitras WHERE approval = 'pending'"),
    openCases: count("SELECT COUNT(*) FROM cases WHERE status <> 'resolved'"),
    resolvedCases: count("SELECT COUNT(*) FROM cases WHERE status = 'resolved'"),
    checkins: count('SELECT COUNT(*) FROM checkins'),
    unassignedFarmers: count(
      'SELECT COUNT(*) FROM farmers f WHERE NOT EXISTS (SELECT 1 FROM assignments a WHERE a.farmer_id = f.user_id AND a.ended_at IS NULL)',
    ),
  };
}

/** CSV exports. They carry no wellbeing, safety or trigger fields. */
export function exportCsv(ctx, kind) {
  if (kind === 'farmers') {
    const rows = listFarmers(ctx, { role: 'admin' }, { page: 1, limit: 100000 }).items.map((f) => ({
      id: f.id,
      name: f.name,
      taluk: f.taluk,
      village: f.village,
      land_acres: f.landAcres,
      zone: f.zone,
      score: f.score,
      last_checkin: f.lastCheckinAt,
      mitra: f.mitraName,
      open_case: f.hasOpenCase ? 'yes' : 'no',
    }));
    return toCsv(
      [
        'id',
        'name',
        'taluk',
        'village',
        'land_acres',
        'zone',
        'score',
        'last_checkin',
        'mitra',
        'open_case',
      ],
      rows,
    );
  }
  if (kind === 'cases') {
    const rows = ctx.db
      .prepare(
        `SELECT c.id, u.name AS farmer, t.name AS taluk, mu.name AS mitra, c.status, c.priority, c.opened_at,
           c.acknowledged_at, c.contacted_at, c.resolved_at, c.closed_by_admin, c.escalated_at, c.stalled_at
         FROM cases c JOIN users u ON u.id = c.farmer_id JOIN farmers f ON f.user_id = c.farmer_id
         JOIN taluks t ON t.id = f.taluk_id LEFT JOIN users mu ON mu.id = c.mitra_id ORDER BY c.id`,
      )
      .all();
    return toCsv(
      [
        'id',
        'farmer',
        'taluk',
        'mitra',
        'status',
        'priority',
        'opened_at',
        'acknowledged_at',
        'contacted_at',
        'resolved_at',
        'closed_by_admin',
        'escalated_at',
        'stalled_at',
      ],
      rows,
    );
  }
  const rows = ctx.db
    .prepare(
      `SELECT u.id, u.name, t.name AS taluk, m.approval, m.on_duty, m.capacity,
         (SELECT COUNT(*) FROM assignments a WHERE a.mitra_id = u.id AND a.ended_at IS NULL) AS farmers
       FROM mitras m JOIN users u ON u.id = m.user_id JOIN taluks t ON t.id = m.taluk_id ORDER BY u.id`,
    )
    .all();
  return toCsv(['id', 'name', 'taluk', 'approval', 'on_duty', 'capacity', 'farmers'], rows);
}

/** How many farmers a broadcast would reach, so the admin sees the number before sending. */
export function previewBroadcast(ctx, { audience, talukId }) {
  if (audience === 'taluk' && !talukId)
    throw badRequest('talukId is required for a taluk broadcast');
  const recipients = ctx.db
    .prepare(
      `SELECT COUNT(*) FROM farmers f JOIN users u ON u.id = f.user_id WHERE u.status = 'active'
       AND (? = 'all' OR f.taluk_id = ?)`,
    )
    .pluck()
    .get(audience, talukId ?? null);
  return { recipients };
}

export function listAudit(ctx, { action, entity, entityId, actorId, page, limit }) {
  const where = [];
  const params = {};
  if (action) {
    where.push('l.action LIKE @action');
    params.action = `${action}%`;
  }
  if (entity) {
    where.push('l.entity = @entity');
    params.entity = entity;
  }
  if (entityId) {
    where.push('l.entity_id = @entityId');
    params.entityId = entityId;
  }
  if (actorId) {
    where.push('l.actor_id = @actorId');
    params.actorId = actorId;
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const from = `FROM audit_log l LEFT JOIN users u ON u.id = l.actor_id ${clause}`;
  const total = ctx.db.prepare(`SELECT COUNT(*) ${from}`).pluck().get(params);
  const items = ctx.db
    .prepare(
      `SELECT l.id, l.action, l.entity, l.entity_id AS entityId, l.meta_json AS meta, l.at, l.actor_id AS actorId,
         u.name AS actorName ${from} ORDER BY l.id DESC LIMIT @limit OFFSET @offset`,
    )
    .all({ ...params, limit, offset: (page - 1) * limit })
    .map((row) => ({ ...row, meta: row.meta ? JSON.parse(row.meta) : null }));
  return { total, page, limit, items };
}

export function getMitraDetail(ctx, mitraId) {
  const mitra = listMitras(ctx, { page: 1, limit: 500 }).items.find((m) => m.id === mitraId);
  if (!mitra) throw notFound();
  const farmers = ctx.db
    .prepare(
      `SELECT u.id, u.name, t.name AS taluk,
         (SELECT s.zone FROM scores s WHERE s.farmer_id = u.id ORDER BY s.id DESC LIMIT 1) AS zone,
         (SELECT s.final FROM scores s WHERE s.farmer_id = u.id ORDER BY s.id DESC LIMIT 1) AS score
       FROM assignments a JOIN users u ON u.id = a.farmer_id JOIN farmers f ON f.user_id = u.id
       JOIN taluks t ON t.id = f.taluk_id WHERE a.mitra_id = ? AND a.ended_at IS NULL ORDER BY u.id`,
    )
    .all(mitraId);
  const cases = ctx.db
    .prepare(
      'SELECT status, opened_at, acknowledged_at, contacted_at FROM cases WHERE mitra_id = ?',
    )
    .all(mitraId);
  const minutes = (rows, field) =>
    rows.filter((c) => c[field]).map((c) => (new Date(c[field]) - new Date(c.opened_at)) / 60000);
  const median = (values) => {
    if (values.length === 0) return null;
    const sorted = [...values].sort((a, b) => a - b);
    return Math.round(sorted[Math.floor(sorted.length / 2)]);
  };
  return {
    mitra,
    farmers,
    performance: {
      cases: cases.length,
      resolved: cases.filter((c) => c.status === 'resolved').length,
      acknowledgeMedianMinutes: median(minutes(cases, 'acknowledged_at')),
      contactMedianMinutes: median(minutes(cases, 'contacted_at')),
    },
  };
}

export function updateMitraCapacity(ctx, admin, mitraId, capacity) {
  const result = ctx.db
    .prepare('UPDATE mitras SET capacity = ? WHERE user_id = ?')
    .run(capacity, mitraId);
  if (result.changes === 0) throw notFound();
  audit(ctx, admin.id, 'mitra.capacity', 'user', mitraId, { capacity });
  return getMitraDetail(ctx, mitraId).mitra;
}
