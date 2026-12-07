import { audit } from '../../lib/audit.js';
import { forbidden, notFound } from '../../lib/http.js';
import { addDays } from '../../lib/time.js';
import { WELLBEING_IDS } from '../../config/checkin-questions.js';
import { latestScore, staffScoreView } from '../checkins/service.js';
import { assertAssigned } from '../checkins/service.js';
import { lastReported, verifiedFacts } from '../checkins/scoring.js';
import { handleMitraOffDuty } from '../cases/service.js';
import { notifyAdmins } from '../notifications/service.js';

export function getFarmerSelf(ctx, farmerId) {
  const row = ctx.db
    .prepare(
      `SELECT u.id, u.name, u.preferred_lang AS preferredLang, f.phone, f.village, f.land_acres AS landAcres,
         f.lat, f.lng, f.onboarding_complete AS onboardingComplete, t.id AS talukId, t.name AS taluk
       FROM users u JOIN farmers f ON f.user_id = u.id JOIN taluks t ON t.id = f.taluk_id WHERE u.id = ?`,
    )
    .get(farmerId);
  return {
    ...row,
    onboardingComplete: Boolean(row.onboardingComplete),
    locationApproximate: true,
  };
}

export function updateFarmerSelf(ctx, farmerId, patch) {
  const round = (n) => Math.round(n * 100) / 100;
  ctx.db.transaction(() => {
    if (patch.name !== undefined)
      ctx.db.prepare('UPDATE users SET name = ? WHERE id = ?').run(patch.name, farmerId);
    if (patch.preferredLang !== undefined) {
      ctx.db
        .prepare('UPDATE users SET preferred_lang = ? WHERE id = ?')
        .run(patch.preferredLang, farmerId);
    }
    if (patch.village !== undefined)
      ctx.db
        .prepare('UPDATE farmers SET village = ? WHERE user_id = ?')
        .run(patch.village, farmerId);
    if (patch.location) {
      ctx.db
        .prepare('UPDATE farmers SET lat = ?, lng = ? WHERE user_id = ?')
        .run(round(patch.location.lat), round(patch.location.lng), farmerId);
    }
    audit(ctx, farmerId, 'farmer.updated', 'user', farmerId, { fields: Object.keys(patch) });
  })();
  return getFarmerSelf(ctx, farmerId);
}

/** The assigned Mitra as the farmer sees them. The phone is included because the farmer is signed in. */
export function getFarmerMitra(ctx, farmerId) {
  return (
    ctx.db
      .prepare(
        `SELECT u.name, m.phone, t.name AS taluk, a.out_of_taluk AS outOfTaluk, m.on_duty AS onDuty
         FROM assignments a JOIN mitras m ON m.user_id = a.mitra_id JOIN users u ON u.id = a.mitra_id
         JOIN taluks t ON t.id = m.taluk_id WHERE a.farmer_id = ? AND a.ended_at IS NULL`,
      )
      .get(farmerId) ?? null
  );
}

export function mitraSummary(ctx, farmerId) {
  const mitra = getFarmerMitra(ctx, farmerId);
  return mitra
    ? { name: mitra.name, taluk: mitra.taluk, outOfTaluk: Boolean(mitra.outOfTaluk) }
    : null;
}

export function requestReassignment(ctx, farmerId, reason) {
  const pending = ctx.db
    .prepare("SELECT 1 FROM reassignment_requests WHERE farmer_id = ? AND status = 'pending'")
    .get(farmerId);
  if (pending) return { created: false };
  const id = ctx.db
    .prepare('INSERT INTO reassignment_requests (farmer_id, reason, created_at) VALUES (?, ?, ?)')
    .run(farmerId, reason, ctx.now()).lastInsertRowid;
  notifyAdmins(ctx, {
    kind: 'reassignment_request',
    title: 'Mitra change requested',
    body: 'A farmer asked for a different Mitra.',
  });
  return { created: true, id: Number(id) };
}

/** A Mitra asks admins to move one of their farmers. Admins decide; the farmer is not told the reason. */
export function requestReassignmentByMitra(ctx, mitraId, farmerId, reason) {
  assertAssigned(ctx, mitraId, farmerId);
  const pending = ctx.db
    .prepare("SELECT 1 FROM reassignment_requests WHERE farmer_id = ? AND status = 'pending'")
    .get(farmerId);
  if (pending) return { created: false };
  const id = ctx.db
    .prepare('INSERT INTO reassignment_requests (farmer_id, reason, created_at) VALUES (?, ?, ?)')
    .run(farmerId, `Requested by the Mitra: ${reason}`, ctx.now()).lastInsertRowid;
  notifyAdmins(ctx, {
    kind: 'reassignment_request',
    title: 'Mitra change requested',
    body: 'A Mitra asked to hand over a farmer.',
  });
  audit(ctx, mitraId, 'reassignment.requested', 'reassignment', Number(id));
  return { created: true, id: Number(id) };
}

const FARMER_LIST_SQL = `
  SELECT u.id, u.name, f.phone, f.village, f.land_acres AS landAcres, t.id AS talukId, t.name AS taluk,
    f.onboarding_complete AS onboardingComplete, a.mitra_id AS mitraId, mu.name AS mitraName, a.out_of_taluk AS outOfTaluk,
    (SELECT s.final FROM scores s WHERE s.farmer_id = u.id ORDER BY s.id DESC LIMIT 1) AS score,
    (SELECT s.zone FROM scores s WHERE s.farmer_id = u.id ORDER BY s.id DESC LIMIT 1) AS zone,
    (SELECT s.trend FROM scores s WHERE s.farmer_id = u.id ORDER BY s.id DESC LIMIT 1) AS trend,
    (SELECT c.created_at FROM checkins c WHERE c.farmer_id = u.id ORDER BY c.id DESC LIMIT 1) AS lastCheckinAt,
    EXISTS (SELECT 1 FROM cases c WHERE c.farmer_id = u.id AND c.status <> 'resolved') AS hasOpenCase
  FROM users u JOIN farmers f ON f.user_id = u.id JOIN taluks t ON t.id = f.taluk_id
  LEFT JOIN assignments a ON a.farmer_id = u.id AND a.ended_at IS NULL
  LEFT JOIN users mu ON mu.id = a.mitra_id`;

function paged(ctx, sql, where, params, { page, limit }, order) {
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = ctx.db.prepare(`SELECT COUNT(*) FROM (${sql} ${clause})`).pluck().get(params);
  const items = ctx.db
    .prepare(`${sql} ${clause} ${order} LIMIT @limit OFFSET @offset`)
    .all({ ...params, limit, offset: (page - 1) * limit });
  return { total, page, limit, items };
}

const farmerRow = (row) => ({
  ...row,
  onboardingComplete: Boolean(row.onboardingComplete),
  hasOpenCase: Boolean(row.hasOpenCase),
  outOfTaluk: Boolean(row.outOfTaluk),
});

export function listFarmers(ctx, user, filters) {
  const where = [];
  const params = {};
  if (user.role === 'mitra') {
    where.push('a.mitra_id = @me');
    params.me = user.id;
  }
  if (filters.talukId) {
    where.push('t.id = @talukId');
    params.talukId = filters.talukId;
  }
  if (filters.zone) {
    where.push('zone = @zone');
    params.zone = filters.zone;
  }
  if (filters.mitraId && user.role === 'admin') {
    where.push('a.mitra_id = @mitraId');
    params.mitraId = filters.mitraId;
  }
  if (filters.unassigned) where.push('a.mitra_id IS NULL');
  if (filters.overdue) {
    where.push(
      'onboardingComplete = 1 AND (lastCheckinAt IS NULL OR lastCheckinAt < @overdueBefore)',
    );
    params.overdueBefore = addDays(ctx.now(), -14);
  }
  if (filters.search) {
    where.push('u.name LIKE @search');
    params.search = `%${filters.search}%`;
  }
  const result = paged(ctx, FARMER_LIST_SQL, where, params, filters, 'ORDER BY u.id');
  return { ...result, items: result.items.map(farmerRow) };
}

/** Full record for the assigned Mitra or an admin. Includes internal reasons, verified facts and discrepancies. */
export function getFarmerDetail(ctx, user, farmerId) {
  if (user.role === 'mitra') assertAssigned(ctx, user.id, farmerId);
  const row = ctx.db.prepare(`${FARMER_LIST_SQL} WHERE u.id = ?`).get(farmerId);
  if (!row) throw notFound();
  const scores = ctx.db
    .prepare('SELECT * FROM scores WHERE farmer_id = ? ORDER BY id DESC LIMIT 30')
    .all(farmerId)
    .map(staffScoreView);
  const discrepancies = ctx.db
    .prepare(
      `SELECT id, field, farmer_value AS farmerValue, verified_value AS verifiedValue, origin, created_at AS createdAt
       FROM discrepancies WHERE farmer_id = ? ORDER BY id DESC`,
    )
    .all(farmerId);
  const verified = ctx.db
    .prepare(
      `SELECT v.id, v.field, v.value, v.note, v.created_at AS createdAt, u.name AS mitraName
       FROM mitra_verifications v JOIN users u ON u.id = v.mitra_id WHERE v.farmer_id = ? ORDER BY v.id DESC`,
    )
    .all(farmerId);
  const adminOnly =
    user.role === 'admin'
      ? {
          cases: ctx.db
            .prepare(
              `SELECT id, status, priority, opened_at AS openedAt, resolved_at AS resolvedAt,
                 closed_by_admin AS closedByAdmin FROM cases WHERE farmer_id = ? ORDER BY id DESC`,
            )
            .all(farmerId)
            .map((c) => ({ ...c, closedByAdmin: Boolean(c.closedByAdmin) })),
          mitraHistory: ctx.db
            .prepare(
              `SELECT a.id, u.name AS mitraName, a.mitra_id AS mitraId, a.reason, a.out_of_taluk AS outOfTaluk,
                 a.started_at AS startedAt, a.ended_at AS endedAt
               FROM assignments a JOIN users u ON u.id = a.mitra_id WHERE a.farmer_id = ? ORDER BY a.id DESC`,
            )
            .all(farmerId)
            .map((a) => ({ ...a, outOfTaluk: Boolean(a.outOfTaluk) })),
        }
      : {};
  return {
    ...farmerRow(row),
    ...adminOnly,
    latestScore: scores[0] ?? null,
    scores,
    discrepancies,
    verifiedFacts: verified,
    currentFacts: {
      reported: lastReported(ctx.db, farmerId),
      verified: verifiedFacts(ctx.db, farmerId),
    },
  };
}

/** The latest wellbeing and safety answers. Only the assigned Mitra and admins may call this. */
export function getWellbeingDetail(ctx, user, farmerId) {
  if (user.role === 'mitra') assertAssigned(ctx, user.id, farmerId);
  const checkin = ctx.db
    .prepare(
      'SELECT id, created_at AS at FROM checkins WHERE farmer_id = ? ORDER BY id DESC LIMIT 1',
    )
    .get(farmerId);
  if (!checkin) return { checkinAt: null, answers: [] };
  const answers = ctx.db
    .prepare(
      'SELECT question_id AS id, answer, skipped FROM checkin_answers WHERE checkin_id = ? AND question_id IN (?, ?, ?, ?, ?)',
    )
    .all(checkin.id, ...WELLBEING_IDS, 'safety')
    .map((a) => ({ id: a.id, answer: a.skipped ? 'skipped' : a.answer }));
  return { checkinAt: checkin.at, answers };
}

export function farmerLatest(ctx, farmerId) {
  return latestScore(ctx.db, farmerId);
}

export function listMitras(ctx, filters) {
  const where = [];
  const params = {};
  if (filters.approval) {
    where.push('approval = @approval');
    params.approval = filters.approval;
  }
  if (filters.talukId) {
    where.push('talukId = @talukId');
    params.talukId = filters.talukId;
  }
  const sql = `SELECT u.id, u.name, u.status, m.phone, m.approval, m.on_duty AS onDuty, m.active, m.capacity,
      t.id AS talukId, t.name AS taluk,
      (SELECT COUNT(*) FROM assignments a WHERE a.mitra_id = u.id AND a.ended_at IS NULL) AS farmers,
      (SELECT COUNT(*) FROM cases c JOIN assignments a ON a.farmer_id = c.farmer_id AND a.ended_at IS NULL
         WHERE a.mitra_id = u.id AND c.status <> 'resolved') AS openCases
    FROM users u JOIN mitras m ON m.user_id = u.id JOIN taluks t ON t.id = m.taluk_id`;
  const result = paged(ctx, sql, where, params, filters, 'ORDER BY u.id');
  return {
    ...result,
    items: result.items.map((r) => ({
      ...r,
      onDuty: Boolean(r.onDuty),
      active: Boolean(r.active),
    })),
  };
}

export function getMitraSelf(ctx, mitraId) {
  const row = listMitras(ctx, { page: 1, limit: 500 }).items.find((m) => m.id === mitraId);
  return row;
}

export function updateMitraSelf(ctx, mitraId, patch) {
  ctx.db.transaction(() => {
    if (patch.name !== undefined)
      ctx.db.prepare('UPDATE users SET name = ? WHERE id = ?').run(patch.name, mitraId);
    if (patch.phone !== undefined)
      ctx.db.prepare('UPDATE mitras SET phone = ? WHERE user_id = ?').run(patch.phone, mitraId);
    if (patch.onDuty !== undefined) {
      ctx.db
        .prepare('UPDATE mitras SET on_duty = ? WHERE user_id = ?')
        .run(patch.onDuty ? 1 : 0, mitraId);
      if (!patch.onDuty) handleMitraOffDuty(ctx, mitraId);
    }
    audit(ctx, mitraId, 'mitra.updated', 'user', mitraId, { fields: Object.keys(patch) });
  })();
  return getMitraSelf(ctx, mitraId);
}

export function setMitraApproval(ctx, adminId, mitraId, approval, note = null) {
  const row = ctx.db.prepare('SELECT approval FROM mitras WHERE user_id = ?').get(mitraId);
  if (!row) throw notFound();
  ctx.db.transaction(() => {
    ctx.db.prepare('UPDATE mitras SET approval = ? WHERE user_id = ?').run(approval, mitraId);
    ctx.db
      .prepare('UPDATE users SET status = ? WHERE id = ?')
      .run(approval === 'approved' ? 'active' : 'rejected', mitraId);
    audit(ctx, adminId, `mitra.${approval}`, 'user', mitraId, note ? { note } : null);
  })();
}

export { forbidden };
