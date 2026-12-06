/** How synthetic farmers answer, by risk profile. Fake people only; see docs/demo-script.md. */
export const PROFILES = {
  low: {
    loan: [
      ['none', 80],
      ['d1_30', 15],
      ['d31_90', 5],
    ],
    harvest: [
      ['good', 75],
      ['partial', 20],
      ['failed', 5],
    ],
    market: [
      ['active', 85],
      ['low', 12],
      ['inactive', 3],
    ],
    yes: 0.05,
  },
  mid: {
    loan: [
      ['none', 15],
      ['d1_30', 30],
      ['d31_90', 40],
      ['d90_plus', 15],
    ],
    harvest: [
      ['good', 30],
      ['partial', 50],
      ['failed', 20],
    ],
    market: [
      ['active', 30],
      ['low', 50],
      ['inactive', 20],
    ],
    yes: 0.28,
  },
  high: {
    loan: [
      ['d1_30', 10],
      ['d31_90', 30],
      ['d90_plus', 60],
    ],
    harvest: [
      ['partial', 25],
      ['failed', 75],
    ],
    market: [
      ['low', 30],
      ['inactive', 70],
    ],
    yes: 0.5,
  },
};

const SKIP_RATE = 0.06;

/** Draws one check-in's answers. Safety is always "no" here; the curated safety case sets it explicitly. */
export function drawAnswers(random, profile, landAcres) {
  const spec = PROFILES[profile];
  const answers = {
    loanOverdue: random.weighted(spec.loan),
    harvest: random.weighted(spec.harvest),
    landAcres,
    market: random.weighted(spec.market),
    wellbeing1: random.chance(spec.yes) ? 'yes' : 'no',
    wellbeing2: random.chance(spec.yes) ? 'yes' : 'no',
    wellbeing3: random.chance(spec.yes) ? 'yes' : 'no',
    wellbeing4: random.chance(spec.yes) ? 'yes' : 'no',
    safety: 'no',
  };
  for (const key of Object.keys(answers)) {
    if (key !== 'safety' && random.chance(SKIP_RATE)) answers[key] = null;
  }
  return answers;
}
