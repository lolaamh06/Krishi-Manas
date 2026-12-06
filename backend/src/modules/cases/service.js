import { audit } from '../../lib/audit.js';
import { HttpError, badRequest, conflict, forbidden, notFound } from '../../lib/http.js';
import { getSetting } from '../../lib/settings.js';
import { addMinutes, minutesBetween } from '../../lib/time.js';
import { notify, notifyAdmins } from '../notifications/service.js';

export const STATES = Object.freeze(['open', 'acknowledged', 'contacted', 'visited', 'resolved']);
const PRIORITY_RANK = { normal: 0, high: 1, critical: 2 };
const TRIGGER_PRIORITY = { urgent: 'high', sos: 'critical', safety: 'critical' };
const SOS_REPEAT_MINUTES = 2;

const timestampColumn = {
  acknowledged: 'acknowledged_at',
  contacted: 'contacted_at',
  visited: 'visited_at',
  resolved: 'resolved_at',
};

function ackWindow(ctx, priority) {
  return priority === 'critical'
    ? getSetting(ctx, 'escalation.sosAckMinutes')
    : getSetting(ctx, 'escalation.ackMinutes');
}

export function helplineLine(ctx) {
  const line = getSetting(ctx, 'helpline');
  return `If you want to talk to someone right now, you can call ${line.name} on ${line.number}.`;
}

function event(ctx, caseId, actorId, kind, { from = null, to = null, note = null } = {}) {
  ctx.db
    .prepare(
      'INSERT INTO case_events (case_id, actor_id, kind, from_status, to_status, note, at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
    .run(caseId, actorId ?? null, kind, from, to, note, ctx.now());
}

const getCaseRow = (db, id) => db.prepare('SELECT * FROM cases WHERE id = ?').get(id);

function openCaseFor(db, farmerId) {
  return db
    .prepare("SELECT * FROM cases WHERE farmer_id = ? AND status <> 'resolved'")
    .get(farmerId);
}

const currentMitra = (db, farmerId) =>
  db
    .prepare(
      `SELECT a.mitra_id AS id, (m.on_duty = 1 AND m.active = 1 AND m.approval = 'approved' AND u.status = 'active') AS available
       FROM assignments a JOIN mitras m ON m.user_id = a.mitra_id JOIN users u ON u.id = a.mitra_id
       WHERE a.farmer_id = ? AND a.ended_at IS NULL`,
    )
    .get(farmerId);

const farmerName = (db, farmerId) =>
  db.prepare('SELECT name FROM users WHERE id = ?').pluck().get(farmerId);

const NEUTRAL_STAFF_SMS = 'KrishiManas: a farmer needs a visit. Open the app.';

function fanOut(ctx, row, headline, { alertAdminsAtOnce = false } = {}) {
  const name = farmerName(ctx.db, row.farmer_id);
  const staffBody = `${name}: ${row.priority} priority.`;
  const mitra = currentMitra(ctx.db, row.farmer_id);
  if (mitra?.available) {
    notify(ctx, mitra.id, {
      kind: 'case',
      title: headline,
      body: staffBody,
      caseId: row.id,
      sms: NEUTRAL_STAFF_SMS,
    });
  }
  notifyAdmins(ctx, {
    kind: 'case',
    title: alertAdminsAtOnce ? 'Case without an available Mitra' : headline,
    body: staffBody,
    caseId: row.id,
    sms: NEUTRAL_STAFF_SMS,
  });
  notify(ctx, row.farmer_id, {
    kind: 'case_status',
    title: 'We are getting in touch',
    body: `We have asked your Mitra to contact you soon. ${helplineLine(ctx)}`,
    caseId: row.id,
    sms: `KrishiManas: your Mitra will contact you soon. ${helplineLine(ctx)}`,
  });
}

/**
 * Opens a case for a trigger, or raises the farmer's open case. One open case per farmer; priority only rises.
 * An SOS or safety trigger on an already acknowledged case sets needs_reack and a fresh deadline.
 * @param {'urgent'|'sos'|'safety'} trigger
 * @returns {{case: object, created: boolean, raised: boolean}}
 */
export function openOrRaiseCase(ctx, farmerId, trigger, { silent = false } = {}) {
  const priority = TRIGGER_PRIORITY[trigger];
  const existing = openCaseFor(ctx.db, farmerId);
  const now = ctx.now();
  if (!existing) {
    const mitra = currentMitra(ctx.db, farmerId);
    const noMitra = !mitra?.available;
    const id = Number(
      ctx.db
        .prepare(
          `INSERT INTO cases (farmer_id, mitra_id, status, priority, trigger, opened_at, ack_deadline, escalated_at, no_mitra)
           VALUES (?, ?, 'open', ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          farmerId,
          mitra?.id ?? null,
          priority,
          trigger,
          now,
          addMinutes(now, ackWindow(ctx, priority)),
          noMitra ? now : null,
          noMitra ? 1 : 0,
        ).lastInsertRowid,
    );
    event(ctx, id, null, trigger === 'sos' ? 'sos' : 'opened', { to: 'open' });
    if (noMitra) event(ctx, id, null, 'escalated', { note: 'No available Mitra' });
    const row = getCaseRow(ctx.db, id);
    if (!silent) {
      fanOut(ctx, row, trigger === 'sos' ? 'SOS from a farmer' : 'New case', {
        alertAdminsAtOnce: noMitra,
      });
    }
    return { case: row, created: true, raised: false };
  }

  const higher = PRIORITY_RANK[priority] > PRIORITY_RANK[existing.priority];
  const critical = priority === 'critical';
  const reack = critical && existing.status !== 'open';
  if (!higher && !reack && !(critical && trigger === 'sos')) {
    return { case: existing, created: false, raised: false };
  }
  const nextPriority = higher ? priority : existing.priority;
  let deadline = existing.ack_deadline;
  if (reack) deadline = addMinutes(now, ackWindow(ctx, 'critical'));
  else if (critical) {
    const fresh = addMinutes(now, ackWindow(ctx, 'critical'));
    deadline = deadline && deadline < fresh ? deadline : fresh;
  }
  ctx.db
    .prepare(
      `UPDATE cases SET priority = ?, ack_deadline = ?, needs_reack = ?, reminders_sent = ?, escalated_at = ?
       WHERE id = ?`,
    )
    .run(
      nextPriority,
      deadline,
      reack ? 1 : existing.needs_reack,
      reack ? 0 : existing.reminders_sent,
      reack ? null : existing.escalated_at,
      existing.id,
    );
  event(ctx, existing.id, null, trigger === 'sos' ? 'sos' : 'raised', {
    note: reack ? 'Needs re-acknowledgement' : null,
  });
  const row = getCaseRow(ctx.db, existing.id);
  if (!silent) fanOut(ctx, row, reack ? 'Case needs re-acknowledgement' : 'Case priority raised');
  return { case: row, created: false, raised: true };
}

/** A farmer's SOS. Repeated presses within a couple of minutes do nothing new. */
export function raiseSos(ctx, farmerId) {
  const existing = openCaseFor(ctx.db, farmerId);
  if (existing) {
    const recent = ctx.db
      .prepare(
        "SELECT at FROM case_events WHERE case_id = ? AND kind = 'sos' ORDER BY id DESC LIMIT 1",
      )
      .pluck()
      .get(existing.id);
    if (recent && minutesBetween(recent, ctx.now()) < SOS_REPEAT_MINUTES) {
      return { case: existing, created: false, raised: false, repeated: true };
    }
  }
  return ctx.db.transaction(() => openOrRaiseCase(ctx, farmerId, 'sos'))();
}

function loadCaseFor(ctx, user, caseId) {
  const row = getCaseRow(ctx.db, caseId);
  if (!row) throw notFound();
  assertCaseAccess(ctx, user, row);
  return row;
}

export function assertCaseAccess(ctx, user, row) {
  if (user.role === 'admin') return;
  if (user.role === 'farmer') {
    if (row.farmer_id !== user.id) throw notFound();
    return;
  }
  const assigned = ctx.db
    .prepare('SELECT 1 FROM assignments WHERE farmer_id = ? AND mitra_id = ? AND ended_at IS NULL')
    .get(row.farmer_id, user.id);
  if (!assigned) throw notFound();
}

function requireOpen(row) {
  if (row.status === 'resolved') throw conflict('case_resolved', 'This case is already resolved');
}

/** Mitra or admin acknowledges. Also clears a pending re-acknowledgement. */
export function acknowledgeCase(ctx, user, caseId) {
  return ctx.db.transaction(() => {
    const row = loadCaseFor(ctx, user, caseId);
    requireOpen(row);
    if (row.status !== 'open' && !row.needs_reack) {
      throw conflict('already_acknowledged', 'This case is already acknowledged');
    }
    const reack = row.status !== 'open';
    ctx.db
      .prepare(
        `UPDATE cases SET status = CASE WHEN status = 'open' THEN 'acknowledged' ELSE status END,
           acknowledged_at = ?, ack_deadline = NULL, needs_reack = 0, reminders_sent = 0, stalled_at = NULL
         WHERE id = ?`,
      )
      .run(ctx.now(), caseId);
    event(ctx, caseId, user.id, reack ? 'reacknowledged' : 'acknowledged', {
      from: row.status,
      to: reack ? row.status : 'acknowledged',
    });
    audit(ctx, user.id, 'case.acknowledged', 'case', caseId);
    return getCaseRow(ctx.db, caseId);
  })();
}

/**
 * Moves a case forward to contacted, visited or resolved. Forward only; skipping a state needs a note;
 * visited and resolved always need a note.
 */
export function advanceCase(ctx, user, caseId, to, note) {
  return ctx.db.transaction(() => {
    const row = loadCaseFor(ctx, user, caseId);
    requireOpen(row);
    const from = STATES.indexOf(row.status);
    const target = STATES.indexOf(to);
    if (target <= from)
      throw conflict('invalid_transition', `A case cannot move from ${row.status} to ${to}`);
    const skipped = target - from > 1;
    const needsNote = skipped || to === 'visited' || to === 'resolved';
    if (needsNote && !note?.trim()) {
      throw badRequest(
        skipped ? 'A note is required when skipping a step' : `A note is required to mark ${to}`,
      );
    }
    const now = ctx.now();
    const sets = ['status = @to', 'ack_deadline = NULL', 'needs_reack = 0'];
    for (let i = 1; i <= target; i += 1) {
      const column = timestampColumn[STATES[i]];
      if (i === target || !row[column]) sets.push(`${column} = COALESCE(${column}, @now)`);
    }
    ctx.db
      .prepare(`UPDATE cases SET ${sets.join(', ')} WHERE id = @id`)
      .run({ to, now, id: caseId });
    event(ctx, caseId, user.id, skipped ? 'skipped_ahead' : to, {
      from: row.status,
      to,
      note: note ?? null,
    });
    audit(ctx, user.id, `case.${to}`, 'case', caseId);
    return getCaseRow(ctx.db, caseId);
  })();
}

export function closeCaseByAdmin(ctx, admin, caseId, note) {
  return ctx.db.transaction(() => {
    const row = getCaseRow(ctx.db, caseId);
    if (!row) throw notFound();
    requireOpen(row);
    ctx.db
      .prepare(
        `UPDATE cases SET status = 'resolved', resolved_at = ?, closed_by_admin = 1, ack_deadline = NULL, needs_reack = 0
         WHERE id = ?`,
      )
      .run(ctx.now(), caseId);
    event(ctx, caseId, admin.id, 'closed_by_admin', { from: row.status, to: 'resolved', note });
    audit(ctx, admin.id, 'case.closed_by_admin', 'case', caseId);
    return getCaseRow(ctx.db, caseId);
  })();
}

/** Resets an open case for a new Mitra after reassignment. History is kept in case_events. */
export function resetCaseForNewMitra(ctx, farmerId, newMitraId, actorId) {
  const row = openCaseFor(ctx.db, farmerId);
  if (!row) return null;
  ctx.db
    .prepare(
      `UPDATE cases SET mitra_id = ?, status = 'open', acknowledged_at = NULL, contacted_at = NULL, visited_at = NULL,
         ack_deadline = ?, escalated_at = NULL, reminders_sent = 0, needs_reack = 0, stalled_at = NULL, no_mitra = 0
       WHERE id = ?`,
    )
    .run(newMitraId, addMinutes(ctx.now(), ackWindow(ctx, row.priority)), row.id);
  event(ctx, row.id, actorId, 'reassigned', {
    from: row.status,
    to: 'open',
    note: 'Reset to open for the new Mitra',
  });
  return getCaseRow(ctx.db, row.id);
}

/** A Mitra going off duty hands their unacknowledged cases to the admins straight away. */
export function handleMitraOffDuty(ctx, mitraId) {
  const rows = ctx.db
    .prepare(
      `SELECT c.* FROM cases c JOIN assignments a ON a.farmer_id = c.farmer_id AND a.ended_at IS NULL
       WHERE a.mitra_id = ? AND (c.status = 'open' OR c.needs_reack = 1)`,
    )
    .all(mitraId);
  for (const row of rows) {
    ctx.db
      .prepare(
        'UPDATE cases SET no_mitra = 1, escalated_at = COALESCE(escalated_at, ?) WHERE id = ?',
      )
      .run(ctx.now(), row.id);
    event(ctx, row.id, mitraId, 'mitra_unavailable', { note: 'Mitra went off duty' });
  }
  if (rows.length > 0) {
    notifyAdmins(ctx, {
      kind: 'case',
      title: 'Mitra went off duty with open cases',
      body: `${rows.length} unacknowledged case(s) now need an admin.`,
    });
  }
  return rows.length;
}

/**
 * The job that runs every minute: escalate unacknowledged cases, send reminders, flag stalled cases.
 * All timings come from settings and the injected clock.
 */
export function runEscalation(ctx) {
  const now = ctx.now();
  const maxReminders = getSetting(ctx, 'escalation.maxReminders');
  const summary = { escalated: 0, reminded: 0, stalled: 0 };
  ctx.db.transaction(() => {
    const due = ctx.db
      .prepare(
        "SELECT * FROM cases WHERE status <> 'resolved' AND ack_deadline IS NOT NULL AND ack_deadline <= ?",
      )
      .all(now);
    for (const row of due) {
      const next = addMinutes(now, ackWindow(ctx, row.priority));
      const name = farmerName(ctx.db, row.farmer_id);
      if (!row.escalated_at) {
        ctx.db
          .prepare('UPDATE cases SET escalated_at = ?, ack_deadline = ? WHERE id = ?')
          .run(now, next, row.id);
        event(ctx, row.id, null, 'escalated');
        notifyAdmins(ctx, {
          kind: 'escalation',
          title: 'Case not acknowledged in time',
          body: `${name}: ${row.priority} priority case is waiting.`,
          caseId: row.id,
          sms: NEUTRAL_STAFF_SMS,
        });
        summary.escalated += 1;
      } else if (row.reminders_sent < maxReminders) {
        ctx.db
          .prepare(
            'UPDATE cases SET reminders_sent = reminders_sent + 1, ack_deadline = ? WHERE id = ?',
          )
          .run(next, row.id);
        event(ctx, row.id, null, 'reminder', {
          note: `Reminder ${row.reminders_sent + 1} of ${maxReminders}`,
        });
        notifyAdmins(ctx, {
          kind: 'escalation',
          title: 'Reminder: case still waiting',
          body: `${name}: ${row.priority} priority case is still not acknowledged.`,
          caseId: row.id,
          sms: NEUTRAL_STAFF_SMS,
        });
        summary.reminded += 1;
      } else {
        ctx.db.prepare('UPDATE cases SET ack_deadline = NULL WHERE id = ?').run(row.id);
      }
    }
    const window = getSetting(ctx, 'escalation.contactWindowMinutes');
    const stalled = ctx.db
      .prepare(
        "SELECT * FROM cases WHERE status = 'acknowledged' AND stalled_at IS NULL AND acknowledged_at <= ?",
      )
      .all(addMinutes(now, -window));
    for (const row of stalled) {
      ctx.db.prepare('UPDATE cases SET stalled_at = ? WHERE id = ?').run(now, row.id);
      event(ctx, row.id, null, 'stalled');
      notifyAdmins(ctx, {
        kind: 'stalled',
        title: 'Case stalled: no contact made',
        body: `${farmerName(ctx.db, row.farmer_id)}: acknowledged but not contacted within ${window} minutes.`,
        caseId: row.id,
      });
      summary.stalled += 1;
    }
  })();
  return summary;
}

const CASE_SELECT = `
  SELECT c.*, u.name AS farmer_name, t.name AS taluk_name, t.id AS taluk_id, mu.name AS mitra_name,
    (SELECT s.final FROM scores s WHERE s.farmer_id = c.farmer_id ORDER BY s.id DESC LIMIT 1) AS latest_score,
    (SELECT s.zone FROM scores s WHERE s.farmer_id = c.farmer_id ORDER BY s.id DESC LIMIT 1) AS latest_zone
  FROM cases c JOIN users u ON u.id = c.farmer_id JOIN farmers f ON f.user_id = c.farmer_id
  JOIN taluks t ON t.id = f.taluk_id LEFT JOIN users mu ON mu.id = c.mitra_id`;

function summaryView(row) {
  return {
    id: row.id,
    farmerId: row.farmer_id,
    farmerName: row.farmer_name,
    talukId: row.taluk_id,
    taluk: row.taluk_name,
    mitraId: row.mitra_id,
    mitraName: row.mitra_name,
    status: row.status,
    priority: row.priority,
    trigger: row.trigger,
    openedAt: row.opened_at,
    acknowledgedAt: row.acknowledged_at,
    contactedAt: row.contacted_at,
    visitedAt: row.visited_at,
    resolvedAt: row.resolved_at,
    closedByAdmin: Boolean(row.closed_by_admin),
    ackDeadline: row.ack_deadline,
    escalated: Boolean(row.escalated_at),
    escalatedAt: row.escalated_at,
    remindersSent: row.reminders_sent,
    needsReack: Boolean(row.needs_reack),
    stalled: Boolean(row.stalled_at),
    noMitra: Boolean(row.no_mitra),
    latestScore: row.latest_score,
    latestZone: row.latest_zone,
  };
}

export function listCases(ctx, user, filters) {
  const where = [];
  const params = { limit: filters.limit, offset: (filters.page - 1) * filters.limit };
  if (user.role === 'mitra') {
    where.push(
      'EXISTS (SELECT 1 FROM assignments a WHERE a.farmer_id = c.farmer_id AND a.mitra_id = @me AND a.ended_at IS NULL)',
    );
    params.me = user.id;
  }
  if (filters.status) {
    where.push('c.status = @status');
    params.status = filters.status;
  }
  if (filters.priority) {
    where.push('c.priority = @priority');
    params.priority = filters.priority;
  }
  if (filters.talukId) {
    where.push('f.taluk_id = @talukId');
    params.talukId = filters.talukId;
  }
  if (filters.mitraId && user.role === 'admin') {
    where.push('c.mitra_id = @mitraId');
    params.mitraId = filters.mitraId;
  }
  if (filters.escalated) where.push('c.escalated_at IS NOT NULL');
  if (filters.stalled) where.push('c.stalled_at IS NOT NULL');
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const order = `ORDER BY (c.status = 'resolved'), c.no_mitra DESC,
    CASE c.priority WHEN 'critical' THEN 0 WHEN 'high' THEN 1 ELSE 2 END, c.opened_at`;
  const total = ctx.db
    .prepare(`SELECT COUNT(*) FROM cases c JOIN farmers f ON f.user_id = c.farmer_id ${clause}`)
    .pluck()
    .get(params);
  const rows = ctx.db
    .prepare(`${CASE_SELECT} ${clause} ${order} LIMIT @limit OFFSET @offset`)
    .all(params);
  return { total, page: filters.page, limit: filters.limit, items: rows.map(summaryView) };
}

export function getCaseDetail(ctx, user, caseId) {
  const row = loadCaseFor(ctx, user, caseId);
  const summary = summaryView(ctx.db.prepare(`${CASE_SELECT} WHERE c.id = ?`).get(row.id));
  const events = ctx.db
    .prepare(
      `SELECT e.id, e.kind, e.from_status AS fromStatus, e.to_status AS toStatus, e.note, e.at, u.name AS actorName
       FROM case_events e LEFT JOIN users u ON u.id = e.actor_id WHERE e.case_id = ? ORDER BY e.id`,
    )
    .all(row.id);
  return { ...summary, events };
}

const FARMER_STATUS = {
  open: 'waiting',
  acknowledged: 'in_contact',
  contacted: 'in_contact',
  visited: 'visited',
  resolved: 'closed',
};

/** A farmer's own case as a simple status. No priority, trigger, reasons or internal notes. */
export function farmerCaseStatus(ctx, farmerId) {
  const row = ctx.db
    .prepare('SELECT * FROM cases WHERE farmer_id = ? ORDER BY id DESC LIMIT 1')
    .get(farmerId);
  const helpline = getSetting(ctx, 'helpline');
  if (!row) return { hasCase: false, helpline };
  return {
    hasCase: true,
    caseId: row.id,
    status: FARMER_STATUS[row.status],
    open: row.status !== 'resolved',
    openedAt: row.opened_at,
    helpline,
  };
}

export { HttpError, forbidden };
