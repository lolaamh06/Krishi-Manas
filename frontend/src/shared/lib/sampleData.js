/**
 * Placeholder numbers for Phase 1 sample regions. None of this is real or derived from any person.
 * Every region that shows it carries a "Sample data" badge. Removed region by region as real APIs arrive.
 */
export const sample = {
  score: { value: 48, zone: 'watch' },
  trend: [52, 49, 55, 61, 58, 54, 50, 48],
  streak: [
    'done',
    'done',
    'missed',
    'done',
    'done',
    'done',
    'done',
    'missed',
    'done',
    'done',
    'done',
    'done',
    'upcoming',
    'upcoming',
  ],
  reasons: [
    { value: 62, tone: 'warn' },
    { value: 41, tone: 'warn' },
    { value: 27, tone: 'info' },
  ],
  tiles: [
    { value: 128, spark: [4, 6, 5, 8, 7, 9, 12] },
    { value: 14, spark: [9, 8, 11, 10, 12, 13, 14] },
    { value: 6, spark: [2, 3, 5, 4, 6, 5, 6] },
  ],
  byTaluk: [32, 27, 22, 18, 11],
  farmers: [
    { id: 'a', score: 71, zone: 'urgent', days: 2 },
    { id: 'b', score: 52, zone: 'watch', days: 5 },
    { id: 'c', score: 33, zone: 'safe', days: 9 },
    { id: 'd', score: 58, zone: 'watch', days: 1 },
  ],
  events: ['open', 'acknowledged', 'contacted'],
  weeks: [
    { safe: 62, watch: 28, urgent: 10 },
    { safe: 60, watch: 29, urgent: 11 },
    { safe: 58, watch: 31, urgent: 12 },
    { safe: 59, watch: 30, urgent: 11 },
    { safe: 61, watch: 28, urgent: 9 },
    { safe: 63, watch: 27, urgent: 8 },
  ],
  zoneTotals: { safe: 63, watch: 27, urgent: 8 },
  funnel: [120, 96, 74, 51],
  radar: [64, 48, 71, 36, 55],
  heat: [
    [3, 5, 2, 7],
    [6, 4, 8, 3],
    [2, 9, 5, 4],
  ],
  histogram: [
    { value: 14, tone: 'ok' },
    { value: 22, tone: 'ok' },
    { value: 31, tone: 'warn' },
    { value: 18, tone: 'warn' },
    { value: 9, tone: 'crit' },
    { value: 4, tone: 'crit' },
  ],
};
