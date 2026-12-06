import { audit } from '../../lib/audit.js';
import { HttpError, badRequest, forbidden, notFound } from '../../lib/http.js';
import { addDays } from '../../lib/time.js';
import { QUESTIONS, WELLBEING_IDS } from '../../config/checkin-questions.js';
import { openOrRaiseCase } from '../cases/service.js';
import { notify } from '../notifications/service.js';
import {
  computeDpi,
  effectiveFacts,
  internalAnswers,
  lastReported,
  loadDpiConfig,
  scoreRow,
  verifiedFacts,
} from './scoring.js';

export const CHECKIN_INTERVAL_DAYS = 14;

const SCORE_COLUMNS = [
  'farmer_id',
  'checkin_id',
  'source',
  'created_at',
  'loan',
  'harvest',
  'land_acres',
  'market',
  'weather',
  'pillar_f',
  'pillar_p',
  'pillar_m',
  'pillar_w',
  'raw',
  'final',
  'zone',
  'forced_by_safety',
  'reasons_json',
  'partial',
  'trend',
  'baseline_final',
  'config_json',
];

const insertScore = (db) =>
  db.prepare(
    `INSERT INTO scores (${SCORE_COLUMNS.join(', ')}) VALUES (${SCORE_COLUMNS.map((c) => `@${c}`).join(', ')})`,
  );

export const latestScore = (db, farmerId) =>
  db.prepare('SELECT * FROM scores WHERE farmer_id = ? ORDER BY id DESC LIMIT 1').get(farmerId);

const latestCheckinScore = (db, farmerId) =>
  db
    .prepare(
      "SELECT * FROM scores WHERE farmer_id = ? AND source = 'checkin' ORDER BY id DESC LIMIT 1",
    )
    .get(farmerId);

const talukWeather = (db, farmerId) =>
  db
    .prepare(
      'SELECT t.weather FROM farmers f JOIN taluks t ON t.id = f.taluk_id WHERE f.user_id = ?',
    )
    .pluck()
    .get(farmerId);

/** What a farmer may see of a score: no wellbeing pillar, no internal reasons, no safety flag. */
export function farmerScoreView(row) {
  return {
    id: row.id,
    final: row.final,
    zone: row.zone,
    trend: row.trend,
    partial: Boolean(row.partial),
    source: row.source,
    createdAt: row.created_at,
    pillars: { F: row.pillar_f, P: row.pillar_p, M: row.pillar_m },
    reasons: JSON.parse(row.reasons_json)
      .filter((reason) => !reason.internal)
      .map(({ code, contribution }) => ({ code, contribution })),
  };
}

/** What a Mitra or admin sees: everything, including internal reasons. */
export function staffScoreView(row) {
  return {
    ...farmerScoreView(row),
    pillars: { F: row.pillar_f, P: row.pillar_p, M: row.pillar_m, W: row.pillar_w },
    reasons: JSON.parse(row.reasons_json),
    forcedBySafety: Boolean(row.forced_by_safety),
    baselineFinal: row.baseline_final,
  };
}

export function checkinStatus(ctx, farmerId) {
  const last = ctx.db
    .prepare('SELECT created_at FROM checkins WHERE farmer_id = ? ORDER BY id DESC LIMIT 1')
    .get(farmerId);
  if (!last) {
    return { onboardingIncomplete: true, lastCheckinAt: null, nextDueAt: null, dueNow: true };
  }
  const nextDueAt = addDays(last.created_at, CHECKIN_INTERVAL_DAYS);
  return {
    onboardingIncomplete: false,
    lastCheckinAt: last.created_at,
    nextDueAt,
    dueNow: ctx.now() >= nextDueAt,
  };
}

export function questionList() {
  return QUESTIONS.map(({ id, kind, options, min, max, i18nKey }) => ({
    id,
    kind,
    ...(options ? { options } : {}),
    ...(min !== undefined ? { min, max } : {}),
    i18nKey,
    skippable: true,
  }));
}

function splitAnswers(answers) {
  const answered = {};
  const skipped = new Set();
  for (const question of QUESTIONS) {
    const value = answers[question.id];
    if (value === undefined || value === null || value === 'skipped') skipped.add(question.id);
    else answered[question.id] = value;
  }
  return { answered, skipped };
}

function differs(field, a, b) {
  return field === 'landAcres' ? Math.abs(Number(a) - Number(b)) > 0.01 : a !== b;
}

function recordDiscrepancies(ctx, farmerId, verified, answered, origin) {
  const insert = ctx.db.prepare(
    `INSERT INTO discrepancies (farmer_id, field, farmer_value, verified_value, origin, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  for (const field of Object.keys(verified)) {
    if (answered[field] !== undefined && differs(field, answered[field], verified[field])) {
      insert.run(
        farmerId,
        field,
        String(answered[field]),
        String(verified[field]),
        origin,
        ctx.now(),
      );
    }
  }
}

/**
 * Stores one check-in and its score in a single transaction, then applies the case triggers.
 * The previous check-in's final score is the baseline; recomputes never move it.
 */
export function submitCheckin(ctx, farmerId, answers) {
  return ctx.db.transaction(() => {
    const farmer = ctx.db.prepare('SELECT land_acres FROM farmers WHERE user_id = ?').get(farmerId);
    const { answered, skipped } = splitAnswers(answers);
    const verified = verifiedFacts(ctx.db, farmerId);
    const previous = lastReported(ctx.db, farmerId);
    const facts = effectiveFacts({
      verified,
      answered,
      previous,
      registeredLand: farmer.land_acres,
    });
    const baseline = latestCheckinScore(ctx.db, farmerId);
    const config = loadDpiConfig(ctx);
    const weather = talukWeather(ctx.db, farmerId);
    const result = computeDpi(
      {
        loanOverdue: facts.loanOverdue,
        harvest: facts.harvest,
        landAcres: facts.landAcres,
        market: facts.market,
        weather,
        wellbeing: WELLBEING_IDS.map((id) => (skipped.has(id) ? 'skipped' : answered[id])),
        safety: skipped.has('safety') ? 'skipped' : answered.safety,
        previousFinal: baseline?.final ?? null,
      },
      config,
    );
    const checkinId = Number(
      ctx.db
        .prepare('INSERT INTO checkins (farmer_id, created_at) VALUES (?, ?)')
        .run(farmerId, ctx.now()).lastInsertRowid,
    );
    const insertAnswer = ctx.db.prepare(
      'INSERT INTO checkin_answers (checkin_id, question_id, answer, skipped) VALUES (?, ?, ?, ?)',
    );
    for (const question of QUESTIONS) {
      const isSkipped = skipped.has(question.id);
      insertAnswer.run(
        checkinId,
        question.id,
        isSkipped ? null : String(answered[question.id]),
        isSkipped ? 1 : 0,
      );
    }
    if (answered.landAcres !== undefined) {
      ctx.db
        .prepare('UPDATE farmers SET land_acres = ? WHERE user_id = ?')
        .run(answered.landAcres, farmerId);
    }
    ctx.db.prepare('UPDATE farmers SET onboarding_complete = 1 WHERE user_id = ?').run(farmerId);
    recordDiscrepancies(ctx, farmerId, verified, answered, 'checkin');

    const scoreId = Number(
      insertScore(ctx.db).run({
        farmer_id: farmerId,
        checkin_id: checkinId,
        source: 'checkin',
        created_at: ctx.now(),
        ...scoreRow(result, facts, weather),
        baseline_final: baseline?.final ?? null,
        config_json: JSON.stringify(config),
      }).lastInsertRowid,
    );
    audit(ctx, farmerId, 'checkin.submitted', 'checkin', checkinId, { skippedCount: skipped.size });

    if (answered.safety === 'yes') openOrRaiseCase(ctx, farmerId, 'safety');
    else if (result.zone === 'urgent') openOrRaiseCase(ctx, farmerId, 'urgent');

    const row = ctx.db.prepare('SELECT * FROM scores WHERE id = ?').get(scoreId);
    return { checkinId, score: row };
  })();
}

/** Score preview for a signed-in farmer. Nothing is stored and wellbeing is not scored. */
export function previewScore(ctx, farmerId, input) {
  const config = loadDpiConfig(ctx);
  const result = computeDpi(
    { ...input, weather: input.weather ?? talukWeather(ctx.db, farmerId) },
    config,
  );
  return {
    pillars: { F: result.pillars.F, P: result.pillars.P, M: result.pillars.M },
    final: result.final,
    zone: result.zone,
    reasons: result.reasons
      .filter((r) => !r.internal)
      .map(({ code, contribution }) => ({ code, contribution })),
    partial: true,
  };
}

/**
 * Works out what the latest score would become with current verified facts and weather, using the original
 * check-in's answers, baseline and configuration. Writes nothing.
 */
export function planRecompute(ctx, farmerId, { weather } = {}) {
  const latest = latestScore(ctx.db, farmerId);
  if (!latest) return null;
  const verified = verifiedFacts(ctx.db, farmerId);
  const facts = effectiveFacts({
    verified,
    answered: {
      loanOverdue: latest.loan,
      harvest: latest.harvest,
      landAcres: latest.land_acres,
      market: latest.market,
    },
    previous: {},
    registeredLand: latest.land_acres,
  });
  const weatherNow = weather ?? talukWeather(ctx.db, farmerId);
  const { wellbeing, safety } = internalAnswers(ctx.db, latest.checkin_id);
  const config = JSON.parse(latest.config_json);
  const result = computeDpi(
    { ...facts, weather: weatherNow, wellbeing, safety, previousFinal: latest.baseline_final },
    config,
  );
  return { latest, facts, weather: weatherNow, result, config };
}

/**
 * Stores a recompute of the latest score. The baseline stays the original check-in's baseline.
 * Opens a case when the farmer newly reaches Urgent.
 * @returns {{before: object, after: object, opened: object|null}|null}
 */
export function recomputeFarmer(ctx, farmerId, { silent = false } = {}) {
  const plan = planRecompute(ctx, farmerId);
  if (!plan) return null;
  const { latest, facts, weather, result, config } = plan;
  const scoreId = Number(
    insertScore(ctx.db).run({
      farmer_id: farmerId,
      checkin_id: latest.checkin_id,
      source: 'recompute',
      created_at: ctx.now(),
      ...scoreRow(result, facts, weather),
      baseline_final: latest.baseline_final,
      config_json: JSON.stringify(config),
    }).lastInsertRowid,
  );
  let opened = null;
  if (result.zone === 'urgent' && latest.zone !== 'urgent') {
    opened = openOrRaiseCase(ctx, farmerId, 'urgent', { silent });
  }
  return {
    before: latest,
    after: ctx.db.prepare('SELECT * FROM scores WHERE id = ?').get(scoreId),
    opened,
  };
}

function assertAssigned(ctx, mitraId, farmerId) {
  const found = ctx.db
    .prepare('SELECT 1 FROM assignments WHERE farmer_id = ? AND mitra_id = ? AND ended_at IS NULL')
    .get(farmerId, mitraId);
  if (!found) throw forbidden();
}

export { assertAssigned };

/** A Mitra records facts they checked in person. They override the farmer's answers until a newer update. */
export function verifyFacts(ctx, mitraId, farmerId, { facts, note }) {
  assertAssigned(ctx, mitraId, farmerId);
  const fields = Object.keys(facts);
  if (fields.length === 0) throw badRequest('Give at least one fact to verify');
  return ctx.db.transaction(() => {
    const reported = lastReported(ctx.db, farmerId);
    const insert = ctx.db.prepare(
      `INSERT INTO mitra_verifications (farmer_id, mitra_id, field, value, note, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    );
    const discrepancy = ctx.db.prepare(
      `INSERT INTO discrepancies (farmer_id, field, farmer_value, verified_value, origin, created_at)
       VALUES (?, ?, ?, ?, 'verification', ?)`,
    );
    for (const field of fields) {
      insert.run(farmerId, mitraId, field, String(facts[field]), note, ctx.now());
      const claimed = reported[field];
      if (claimed !== undefined && differs(field, claimed, facts[field])) {
        discrepancy.run(farmerId, field, String(claimed), String(facts[field]), ctx.now());
      }
    }
    audit(ctx, mitraId, 'facts.verified', 'user', farmerId, { fields });
    return recomputeFarmer(ctx, farmerId);
  })();
}

/** Dry run of a weather advisory change for one taluk: who changes zone and which cases would open. */
export function previewAdvisory(ctx, talukId, advisory) {
  const taluk = ctx.db.prepare('SELECT id, name, weather FROM taluks WHERE id = ?').get(talukId);
  if (!taluk) throw notFound();
  const farmers = ctx.db
    .prepare(
      `SELECT f.user_id FROM farmers f WHERE f.taluk_id = ?
       AND EXISTS (SELECT 1 FROM scores s WHERE s.farmer_id = f.user_id) ORDER BY f.user_id`,
    )
    .pluck()
    .all(talukId);
  const changes = [];
  let casesToOpen = 0;
  for (const farmerId of farmers) {
    const plan = planRecompute(ctx, farmerId, { weather: advisory });
    const hasOpenCase = ctx.db
      .prepare("SELECT 1 FROM cases WHERE farmer_id = ? AND status <> 'resolved'")
      .get(farmerId);
    const opens = plan.result.zone === 'urgent' && plan.latest.zone !== 'urgent' && !hasOpenCase;
    if (opens) casesToOpen += 1;
    if (plan.result.zone !== plan.latest.zone || plan.result.final !== plan.latest.final) {
      changes.push({
        farmerId,
        from: { final: plan.latest.final, zone: plan.latest.zone },
        to: { final: plan.result.final, zone: plan.result.zone },
        opensCase: Boolean(opens),
      });
    }
  }
  return {
    taluk: { id: taluk.id, name: taluk.name, current: taluk.weather, proposed: advisory },
    farmersAffected: farmers.length,
    zoneChanges: changes.filter((c) => c.from.zone !== c.to.zone).length,
    casesToOpen,
    changes,
  };
}

/**
 * Applies a weather advisory to a taluk and recomputes every scored farmer in it, in one transaction.
 * Mitras, admins and farmers each get one grouped notification instead of one per case.
 */
export function applyAdvisory(ctx, adminId, talukId, advisory) {
  const taluk = ctx.db.prepare('SELECT id, name FROM taluks WHERE id = ?').get(talukId);
  if (!taluk) throw notFound();
  return ctx.db.transaction(() => {
    ctx.db.prepare('UPDATE taluks SET weather = ? WHERE id = ?').run(advisory, talukId);
    const farmers = ctx.db
      .prepare(
        `SELECT f.user_id FROM farmers f WHERE f.taluk_id = ?
         AND EXISTS (SELECT 1 FROM scores s WHERE s.farmer_id = f.user_id) ORDER BY f.user_id`,
      )
      .pluck()
      .all(talukId);
    const opened = [];
    for (const farmerId of farmers) {
      const outcome = recomputeFarmer(ctx, farmerId, { silent: true });
      if (outcome?.opened?.created) opened.push(outcome.opened.case);
    }
    audit(ctx, adminId, 'weather.advisory', 'taluk', talukId, {
      advisory,
      recomputed: farmers.length,
    });
    notifyAdvisory(ctx, taluk, advisory, farmers, opened);
    return { recomputed: farmers.length, casesOpened: opened.length };
  })();
}

function notifyAdvisory(ctx, taluk, advisory, farmerIds, openedCases) {
  const label = advisory === 'none' ? 'cleared' : `set to ${advisory}`;
  for (const farmerId of farmerIds) {
    notify(ctx, farmerId, {
      kind: 'advisory',
      title: 'Weather advisory updated',
      body: `The weather advisory for ${taluk.name} was ${label}. Your status may have been updated.`,
    });
  }
  const perMitra = new Map();
  for (const c of openedCases) perMitra.set(c.mitra_id, (perMitra.get(c.mitra_id) ?? 0) + 1);
  for (const [mitraId, count] of perMitra) {
    if (mitraId) {
      notify(ctx, mitraId, {
        kind: 'cases_opened',
        title: 'New cases after an advisory change',
        body: `${count} of your farmers need attention after the weather advisory for ${taluk.name} was ${label}.`,
        sms: 'KrishiManas: farmers need a visit. Open the app.',
      });
    }
  }
  const admins = ctx.db
    .prepare("SELECT id FROM users WHERE role = 'admin' AND status = 'active'")
    .pluck()
    .all();
  for (const adminId of admins) {
    notify(ctx, adminId, {
      kind: 'advisory',
      title: 'Weather advisory applied',
      body: `${taluk.name} advisory was ${label}: ${farmerIds.length} farmers recomputed, ${openedCases.length} cases opened.`,
    });
  }
}

export function farmerHistory(ctx, farmerId) {
  return ctx.db
    .prepare('SELECT * FROM scores WHERE farmer_id = ? ORDER BY id DESC')
    .all(farmerId)
    .map(farmerScoreView);
}

export { HttpError };
