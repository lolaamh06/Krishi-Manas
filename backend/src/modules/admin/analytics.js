import { addDays, minutesBetween } from '../../lib/time.js';

const WEEKS = 12;
const ZONES = ['safe', 'watch', 'urgent'];

function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const value = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return Math.round(value * 10) / 10;
}

const countBy = (items, key, keys) =>
  keys.map((k) => ({ [key]: k, count: items.filter((item) => item[key] === k).length }));

/**
 * Aggregate numbers only: no names, no wellbeing, no safety. A Mitra gets the same shape limited to their farmers.
 * Shapes are documented in docs/api.md and match the Phase 1 chart components (series of {label, value} style rows).
 */
export function buildAnalytics(ctx, user, { talukId = null, weeks = WEEKS } = {}) {
  const { db } = ctx;
  const now = ctx.now();
  const scoped = user.role === 'mitra';
  const farmers = db
    .prepare(
      `SELECT f.user_id AS id, f.taluk_id AS talukId, f.onboarding_complete AS onboarded, a.mitra_id AS mitraId,
         u.created_at AS registeredAt
       FROM farmers f JOIN users u ON u.id = f.user_id
       LEFT JOIN assignments a ON a.farmer_id = f.user_id AND a.ended_at IS NULL
       WHERE (? = 0 OR a.mitra_id = ?) AND (? IS NULL OR f.taluk_id = ?)`,
    )
    .all(scoped ? 1 : 0, user.id, talukId, talukId);
  const ids = new Set(farmers.map((f) => f.id));
  const scores = db
    .prepare(
      'SELECT id, farmer_id, final, zone, created_at, pillar_f, pillar_p, pillar_m, pillar_w FROM scores ORDER BY id',
    )
    .all()
    .filter((s) => ids.has(s.farmer_id));
  const latest = new Map();
  for (const s of scores) latest.set(s.farmer_id, s);
  const latestScores = [...latest.values()];

  const weekEnds = Array.from({ length: weeks }, (_, i) => addDays(now, -(weeks - 1 - i) * 7));
  const zoneTrend = weekEnds.map((end) => {
    const asOf = new Map();
    for (const s of scores) if (s.created_at <= end) asOf.set(s.farmer_id, s);
    const zones = [...asOf.values()];
    return {
      weekEnding: end.slice(0, 10),
      safe: zones.filter((s) => s.zone === 'safe').length,
      watch: zones.filter((s) => s.zone === 'watch').length,
      urgent: zones.filter((s) => s.zone === 'urgent').length,
    };
  });

  const cases = db
    .prepare('SELECT * FROM cases')
    .all()
    .filter((c) => ids.has(c.farmer_id));
  const acked = cases
    .filter((c) => c.acknowledged_at)
    .map((c) => minutesBetween(c.opened_at, c.acknowledged_at));
  const contacted = cases
    .filter((c) => c.contacted_at)
    .map((c) => minutesBetween(c.opened_at, c.contacted_at));

  const lastCheckins = new Map(
    db
      .prepare('SELECT farmer_id, MAX(created_at) AS at FROM checkins GROUP BY farmer_id')
      .all()
      .map((r) => [r.farmer_id, r.at]),
  );
  const checkinsByFarmer = new Map();
  for (const row of db
    .prepare('SELECT farmer_id, created_at FROM checkins ORDER BY created_at')
    .all()) {
    if (!ids.has(row.farmer_id)) continue;
    if (!checkinsByFarmer.has(row.farmer_id)) checkinsByFarmer.set(row.farmer_id, []);
    checkinsByFarmer.get(row.farmer_id).push(row.created_at);
  }
  const assignments = db
    .prepare('SELECT farmer_id, started_at, ended_at FROM assignments')
    .all()
    .filter((a) => ids.has(a.farmer_id));
  const onboarded = farmers.filter((f) => f.onboarded);
  const onTime = onboarded.filter((f) => addDays(lastCheckins.get(f.id), 14) > now).length;

  const taluks = db.prepare('SELECT id, name FROM taluks ORDER BY id').all();
  const talukBreakdown = taluks.map((t) => {
    const here = farmers.filter((f) => f.talukId === t.id);
    const zones = here.map((f) => latest.get(f.id)?.zone);
    return {
      taluk: t.name,
      talukId: t.id,
      farmers: here.length,
      safe: zones.filter((z) => z === 'safe').length,
      watch: zones.filter((z) => z === 'watch').length,
      urgent: zones.filter((z) => z === 'urgent').length,
      openCases: cases.filter(
        (c) => c.status !== 'resolved' && here.some((f) => f.id === c.farmer_id),
      ).length,
    };
  });

  const checkinCounts = db
    .prepare('SELECT farmer_id, COUNT(*) AS n FROM checkins GROUP BY farmer_id')
    .all()
    .filter((r) => ids.has(r.farmer_id));

  const result = {
    generatedAt: now,
    scope: scoped ? 'mitra' : 'district',
    zoneDistribution: ZONES.map((zone) => ({
      zone,
      count: latestScores.filter((s) => s.zone === zone).length,
    })),
    zoneTrend,
    casesByState: countBy(cases, 'status', [
      'open',
      'acknowledged',
      'contacted',
      'visited',
      'resolved',
    ]),
    casesByPriority: countBy(cases, 'priority', ['normal', 'high', 'critical']),
    responseTimes: {
      acknowledgeMedianMinutes: median(acked),
      acknowledgeCount: acked.length,
      contactMedianMinutes: median(contacted),
      contactCount: contacted.length,
    },
    escalations: {
      escalatedCases: cases.filter((c) => c.escalated_at).length,
      reminders: cases.reduce((sum, c) => sum + c.reminders_sent, 0),
      stalledCases: cases.filter((c) => c.stalled_at).length,
    },
    checkinCompliance: {
      onboardedFarmers: onboarded.length,
      onTime,
      overdue: onboarded.length - onTime,
      rate: onboarded.length ? Math.round((onTime / onboarded.length) * 100) : null,
    },
    talukBreakdown,
    weekly: weekEnds.map((end) => {
      const start = addDays(end, -7);
      const open = cases.filter(
        (c) => c.opened_at <= end && (!c.resolved_at || c.resolved_at > end),
      );
      const openedThisWeek = cases.filter((c) => c.opened_at > start && c.opened_at <= end);
      const ackThisWeek = openedThisWeek
        .filter((c) => c.acknowledged_at)
        .map((c) => minutesBetween(c.opened_at, c.acknowledged_at));
      const here = farmers.filter((f) => f.registeredAt <= end);
      const onboardedHere = here.filter((f) => f.onboarded);
      const current = onboardedHere.filter((f) => {
        const last = checkinsByFarmer
          .get(f.id)
          ?.filter((at) => at <= end)
          .at(-1);
        return last && addDays(last, 14) > end;
      });
      return {
        weekEnding: end.slice(0, 10),
        farmers: here.length,
        activeCases: open.length,
        criticalCases: open.filter((c) => c.priority === 'critical').length,
        unassigned: here.filter(
          (f) =>
            !assignments.some(
              (a) =>
                a.farmer_id === f.id && a.started_at <= end && (!a.ended_at || a.ended_at > end),
            ),
        ).length,
        compliance: onboardedHere.length
          ? Math.round((current.length / onboardedHere.length) * 100)
          : null,
        acknowledgeMedianMinutes: median(ackThisWeek),
      };
    }),
    urgentHeatmap: taluks.map((t) => ({
      talukId: t.id,
      taluk: t.name,
      weeks: weekEnds.map((end) => {
        const asOf = new Map();
        for (const s of scores) if (s.created_at <= end) asOf.set(s.farmer_id, s);
        const here = new Set(farmers.filter((f) => f.talukId === t.id).map((f) => f.id));
        return {
          weekEnding: end.slice(0, 10),
          urgent: [...asOf.values()].filter((s) => here.has(s.farmer_id) && s.zone === 'urgent')
            .length,
        };
      }),
    })),
    funnel: [
      { step: 'registered', count: farmers.length },
      { step: 'assigned', count: farmers.filter((f) => f.mitraId).length },
      { step: 'first_checkin', count: onboarded.length },
      { step: 'second_checkin', count: checkinCounts.filter((r) => r.n >= 2).length },
    ],
    scoreHistogram: Array.from({ length: 10 }, (_, i) => ({
      from: i * 10,
      to: i === 9 ? 100 : i * 10 + 9,
      count: latestScores.filter((s) =>
        i === 9 ? s.final >= 90 : s.final >= i * 10 && s.final < i * 10 + 10,
      ).length,
    })),
  };

  if (!scoped) {
    result.pillarsByTaluk = taluks
      .map((t) => {
        const here = new Set(farmers.filter((f) => f.talukId === t.id).map((f) => f.id));
        const rows = latestScores.filter((s) => here.has(s.farmer_id));
        const avg = (key) =>
          rows.length
            ? Math.round((rows.reduce((sum, s) => sum + s[key], 0) / rows.length) * 100)
            : 0;
        return {
          taluk: t.name,
          talukId: t.id,
          farmers: rows.length,
          F: avg('pillar_f'),
          P: avg('pillar_p'),
          M: avg('pillar_m'),
          W: avg('pillar_w'),
        };
      })
      .filter((row) => row.farmers > 0);
    result.schemeUptakeByTaluk = db
      .prepare(
        `SELECT t.id AS talukId, t.name AS taluk, s.slug,
           SUM(CASE WHEN fs.state = 'interested' THEN 1 ELSE 0 END) AS interested,
           SUM(CASE WHEN fs.state = 'applied' THEN 1 ELSE 0 END) AS applied
         FROM farmer_schemes fs JOIN schemes s ON s.id = fs.scheme_id
         JOIN farmers f ON f.user_id = fs.farmer_id JOIN taluks t ON t.id = f.taluk_id
         WHERE (? IS NULL OR t.id = ?) GROUP BY t.id, s.id ORDER BY t.id, s.id`,
      )
      .all(talukId, talukId);
    result.mitraLoad = db
      .prepare(
        `SELECT u.id, u.name, m.capacity,
           (SELECT COUNT(*) FROM assignments a WHERE a.mitra_id = u.id AND a.ended_at IS NULL) AS farmers,
           (SELECT COUNT(*) FROM cases c JOIN assignments a ON a.farmer_id = c.farmer_id AND a.ended_at IS NULL
              WHERE a.mitra_id = u.id AND c.status <> 'resolved') AS openCases
         FROM mitras m JOIN users u ON u.id = m.user_id WHERE m.approval = 'approved' ORDER BY u.id`,
      )
      .all();
    result.schemeUptake = db
      .prepare(
        `SELECT s.slug, s.name_en AS name,
           SUM(CASE WHEN fs.state = 'interested' THEN 1 ELSE 0 END) AS interested,
           SUM(CASE WHEN fs.state = 'applied' THEN 1 ELSE 0 END) AS applied
         FROM schemes s LEFT JOIN farmer_schemes fs ON fs.scheme_id = s.id GROUP BY s.id ORDER BY s.id`,
      )
      .all()
      .map((r) => ({ ...r, interested: r.interested ?? 0, applied: r.applied ?? 0 }));
  }
  return result;
}
