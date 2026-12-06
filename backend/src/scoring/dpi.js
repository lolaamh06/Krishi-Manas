import defaultConfig from '../config/dpi.config.json' with { type: 'json' };

/**
 * Distress Performance Index (DPI). Pure functions: no database, no clock, no randomness.
 * The caller passes the previous final score and the input answers.
 * An unvalidated pilot heuristic, not a clinical tool. See docs/dpi-model.md.
 */

export const LOAN_STATES = Object.freeze(['none', 'd1_30', 'd31_90', 'd90_plus']);
export const HARVEST_OUTCOMES = Object.freeze(['good', 'partial', 'failed']);
export const MARKET_STATES = Object.freeze(['active', 'low', 'inactive']);
export const WEATHER_ADVISORIES = Object.freeze(['none', 'flood', 'drought']);
export const ANSWERS = Object.freeze(['yes', 'no', 'skipped']);
export const WELLBEING_ITEMS = 4;

const loanReason = {
  d1_30: 'loan_overdue_minor',
  d31_90: 'loan_overdue_moderate',
  d90_plus: 'loan_overdue_severe',
};

/**
 * Converts days overdue into the loan state used by the engine.
 * @param {number} days whole days a loan is overdue (0 or less means not overdue)
 * @returns {'none'|'d1_30'|'d31_90'|'d90_plus'}
 */
export function loanStateFromDays(days) {
  if (!(days > 0)) return 'none';
  if (days <= 30) return 'd1_30';
  if (days <= 90) return 'd31_90';
  return 'd90_plus';
}

/**
 * @param {number} score final score, 0 to 100
 * @param {{safeBelow:number, urgentFrom:number}} zones
 * @returns {'safe'|'watch'|'urgent'}
 */
export function zoneFor(score, zones = defaultConfig.zones) {
  if (score >= zones.urgentFrom) return 'urgent';
  if (score >= zones.safeBelow) return 'watch';
  return 'safe';
}

function pick(table, key, name) {
  if (!Object.hasOwn(table, key)) throw new RangeError(`Invalid ${name}: ${String(key)}`);
  return table[key];
}

const round1 = (n) => Math.round(n * 10) / 10;

/**
 * @typedef {object} DpiInput
 * @property {'none'|'d1_30'|'d31_90'|'d90_plus'} loanOverdue
 * @property {'good'|'partial'|'failed'} harvest
 * @property {number} landAcres
 * @property {'active'|'low'|'inactive'} market
 * @property {'none'|'flood'|'drought'} weather
 * @property {Array<'yes'|'no'|'skipped'>} [wellbeing] the four wellbeing answers; missing entries count as skipped
 * @property {'yes'|'no'|'skipped'} [safety] the separate safety answer; never one of the four wellbeing items
 * @property {number|null} [previousFinal] previous final score, or null for a first score
 * @property {number} [loanAmount] stored by callers, never scored
 */

/**
 * @typedef {object} DpiResult
 * @property {{F:number,P:number,M:number,W:number}} pillars each 0 to 1
 * @property {number} raw
 * @property {number} final
 * @property {'safe'|'watch'|'urgent'} zone
 * @property {boolean} forced_by_safety
 * @property {Array<{code:string, contribution:number, internal:boolean}>} reasons top three, largest first
 * @property {boolean} partial true when any wellbeing answer was skipped or missing
 * @property {'improving'|'worsening'|'steady'|null} trend null without a previous score
 */

/**
 * Computes the DPI for one set of answers.
 * @param {DpiInput} input
 * @param {typeof defaultConfig} [config] defaults come from `config/dpi.config.json`
 * @returns {DpiResult}
 */
export function computeDpi(input, config = defaultConfig) {
  const { weights } = config;
  const land = input.landAcres;
  if (typeof land !== 'number' || !Number.isFinite(land) || land < 0) {
    throw new RangeError('Invalid landAcres');
  }
  const previous = input.previousFinal ?? null;
  if (previous !== null && !(previous >= 0 && previous <= 100)) {
    throw new RangeError('Invalid previousFinal');
  }
  const safety = input.safety ?? 'skipped';
  if (!ANSWERS.includes(safety)) throw new RangeError('Invalid safety answer');

  const wellbeing = Array.from(
    { length: WELLBEING_ITEMS },
    (_, i) => input.wellbeing?.[i] ?? 'skipped',
  );
  if (wellbeing.some((answer) => !ANSWERS.includes(answer))) {
    throw new RangeError('Invalid wellbeing answer');
  }

  const F = pick(config.loan, input.loanOverdue, 'loanOverdue');
  const harvest = pick(config.harvest, input.harvest, 'harvest');
  const small = land < config.smallLand.belowAcres;
  const P = Math.min(1, harvest * (small ? config.smallLand.multiplier : 1));
  const marketPart = pick(config.market, input.market, 'market');
  const weatherPart = pick(config.weather, input.weather, 'weather');
  const M = config.marketShare * marketPart + config.weatherShare * weatherPart;
  const yes = wellbeing.filter((answer) => answer === 'yes').length;
  const W = yes / WELLBEING_ITEMS;

  const boosted = F >= config.compound.fAtLeast && P >= config.compound.pAtLeast;
  const multiplier = boosted ? config.compound.multiplier : 1;
  const raw = Math.round(
    Math.min(100, (weights.F * F + weights.P * P + weights.M * M + weights.W * W) * multiplier),
  );

  const smoothed =
    previous === null || raw >= previous
      ? raw
      : Math.round(config.smoothing.newWeight * raw + config.smoothing.previousWeight * previous);

  let final = smoothed;
  const floorApplies = F === config.compoundFloor.f && P === config.compoundFloor.p;
  const compoundLift = floorApplies ? Math.max(0, config.compoundFloor.minFinal - final) : 0;
  if (floorApplies) final = Math.max(final, config.compoundFloor.minFinal);

  const forcedBySafety = safety === 'yes';
  const safetyLift = forcedBySafety ? Math.max(0, config.safetyFloor - final) : 0;
  if (forcedBySafety) final = Math.max(final, config.safetyFloor);

  const candidates = [
    { code: loanReason[input.loanOverdue], value: weights.F * F * multiplier, internal: false },
    {
      code: input.harvest === 'failed' ? 'harvest_failed' : 'harvest_partial',
      value: weights.P * P * multiplier,
      internal: false,
    },
    {
      code: `market_${input.market}`,
      value: weights.M * config.marketShare * marketPart * multiplier,
      internal: false,
    },
    {
      code: `weather_${input.weather}`,
      value: weights.M * config.weatherShare * weatherPart * multiplier,
      internal: false,
    },
    { code: 'wellbeing_concerns', value: weights.W * W * multiplier, internal: true },
    { code: 'severe_debt_failed_harvest', value: compoundLift, internal: false },
    { code: 'safety_override', value: safetyLift, internal: true },
  ];
  const reasons = candidates
    .filter((candidate) => candidate.code && candidate.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, config.reasonCount)
    .map(({ code, value, internal }) => ({ code, contribution: round1(value), internal }));

  let trend = null;
  if (previous !== null) {
    const change = final - previous;
    trend =
      change >= config.trendThreshold
        ? 'worsening'
        : change <= -config.trendThreshold
          ? 'improving'
          : 'steady';
  }

  return {
    pillars: { F, P, M, W },
    raw,
    final,
    zone: zoneFor(final, config.zones),
    forced_by_safety: forcedBySafety,
    reasons,
    partial: wellbeing.some((answer) => answer === 'skipped'),
    trend,
  };
}
