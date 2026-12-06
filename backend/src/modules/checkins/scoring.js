import defaultConfig from '../../config/dpi.config.json' with { type: 'json' };
import { computeDpi } from '../../scoring/index.js';
import { getSetting } from '../../lib/settings.js';
import { WELLBEING_IDS } from '../../config/checkin-questions.js';

/** Defaults with the admin overrides from settings (weights and zone limits) applied. */
export function loadDpiConfig(ctx) {
  const weights = getSetting(ctx, 'dpi.weights');
  const zones = getSetting(ctx, 'dpi.zones');
  return {
    ...defaultConfig,
    weights: weights ?? defaultConfig.weights,
    zones: zones ?? defaultConfig.zones,
  };
}

const FIELD_TO_QUESTION = {
  loanOverdue: 'loanOverdue',
  harvest: 'harvest',
  landAcres: 'landAcres',
  market: 'market',
};

/** Latest Mitra-verified value per field. A newer verification replaces an older one. */
export function verifiedFacts(db, farmerId) {
  const facts = {};
  const rows = db
    .prepare('SELECT field, value FROM mitra_verifications WHERE farmer_id = ? ORDER BY id')
    .all(farmerId);
  for (const row of rows) {
    facts[row.field] = row.field === 'landAcres' ? Number(row.value) : row.value;
  }
  return facts;
}

/** Latest answered (not skipped) value of each question across the farmer's check-ins. */
export function lastReported(db, farmerId) {
  const rows = db
    .prepare(
      `SELECT a.question_id, a.answer FROM checkin_answers a JOIN checkins c ON c.id = a.checkin_id
       WHERE c.farmer_id = ? AND a.skipped = 0 AND a.question_id IN ('loanOverdue','harvest','landAcres','market')
       ORDER BY c.id`,
    )
    .all(farmerId);
  const latest = {};
  for (const row of rows) {
    latest[row.question_id] = row.question_id === 'landAcres' ? Number(row.answer) : row.answer;
  }
  return latest;
}

/** Wellbeing and safety answers of one check-in, as engine input. Never returned to a caller outside scoring. */
export function internalAnswers(db, checkinId) {
  const rows = new Map(
    db
      .prepare('SELECT question_id, answer, skipped FROM checkin_answers WHERE checkin_id = ?')
      .all(checkinId)
      .map((row) => [row.question_id, row.skipped ? 'skipped' : row.answer]),
  );
  return {
    wellbeing: WELLBEING_IDS.map((id) => rows.get(id) ?? 'skipped'),
    safety: rows.get('safety') ?? 'skipped',
  };
}

/** Benign values used only when a farmer has never answered a question. Documented in docs/dpi-model.md. */
export const NEVER_ANSWERED = Object.freeze({
  loanOverdue: 'none',
  harvest: 'good',
  market: 'active',
});

/**
 * Chooses the value used in scoring for each fact: Mitra-verified, else this answer, else the last reported
 * answer, else the farmer's registered land (or a benign default).
 */
export function effectiveFacts({ verified, answered, previous, registeredLand }) {
  const pick = (field) => {
    if (verified[field] !== undefined) return verified[field];
    if (answered[field] !== undefined) return answered[field];
    if (previous[field] !== undefined) return previous[field];
    return field === 'landAcres' ? registeredLand : NEVER_ANSWERED[field];
  };
  return Object.fromEntries(Object.keys(FIELD_TO_QUESTION).map((field) => [field, pick(field)]));
}

export function scoreRow(result, facts, weather) {
  return {
    loan: facts.loanOverdue,
    harvest: facts.harvest,
    land_acres: facts.landAcres,
    market: facts.market,
    weather,
    pillar_f: result.pillars.F,
    pillar_p: result.pillars.P,
    pillar_m: result.pillars.M,
    pillar_w: result.pillars.W,
    raw: result.raw,
    final: result.final,
    zone: result.zone,
    forced_by_safety: result.forced_by_safety ? 1 : 0,
    reasons_json: JSON.stringify(result.reasons),
    partial: result.partial ? 1 : 0,
    trend: result.trend,
  };
}

export { computeDpi };
