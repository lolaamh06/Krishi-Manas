/**
 * The check-in question set. One place for ids, answer kinds and i18n keys.
 * `kind` is 'choice' (one of `options`), 'number' or 'yesno'. Every question is skippable.
 * Wellbeing and safety items carry `internal: true`: their answers are stored only in checkin_answers.
 */
export const QUESTIONS = Object.freeze([
  {
    id: 'loanOverdue',
    kind: 'choice',
    options: ['none', 'd1_30', 'd31_90', 'd90_plus'],
    i18nKey: 'checkin.q.loanOverdue',
  },
  {
    id: 'harvest',
    kind: 'choice',
    options: ['good', 'partial', 'failed'],
    i18nKey: 'checkin.q.harvest',
  },
  { id: 'landAcres', kind: 'number', min: 0, max: 1000, i18nKey: 'checkin.q.landAcres' },
  {
    id: 'market',
    kind: 'choice',
    options: ['active', 'low', 'inactive'],
    i18nKey: 'checkin.q.market',
  },
  { id: 'wellbeing1', kind: 'yesno', internal: true, i18nKey: 'checkin.q.wellbeing1' },
  { id: 'wellbeing2', kind: 'yesno', internal: true, i18nKey: 'checkin.q.wellbeing2' },
  { id: 'wellbeing3', kind: 'yesno', internal: true, i18nKey: 'checkin.q.wellbeing3' },
  { id: 'wellbeing4', kind: 'yesno', internal: true, i18nKey: 'checkin.q.wellbeing4' },
  { id: 'safety', kind: 'yesno', internal: true, i18nKey: 'checkin.q.safety' },
]);

export const WELLBEING_IDS = Object.freeze([
  'wellbeing1',
  'wellbeing2',
  'wellbeing3',
  'wellbeing4',
]);
export const QUESTION_IDS = Object.freeze(QUESTIONS.map((question) => question.id));
