import { computeDpi } from '../../scoring/index.js';

export const DEMO_NOTE = 'partial estimate (wellbeing not included)';

const round2 = (n) => Math.round(n * 100) / 100;

/**
 * Scores the demo answers with no wellbeing and no previous score. Nothing is stored.
 * @param {import('../../scoring/dpi.js').DpiInput} answers
 */
export function scoreDemo(answers) {
  const result = computeDpi({ ...answers, previousFinal: null });
  const { F, P, M } = result.pillars;
  return {
    pillars: { F: round2(F), P: round2(P), M: round2(M) },
    final: result.final,
    zone: result.zone,
    reasons: result.reasons
      .filter((reason) => !reason.internal)
      .map(({ code, contribution }) => ({ code, contribution })),
    partial: true,
    note: DEMO_NOTE,
  };
}
