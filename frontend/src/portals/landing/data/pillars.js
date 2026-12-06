import config from '../../../../../backend/src/config/dpi.config.json';

/**
 * Pillar weights shown in the explainer. Read from the same file the server scores with,
 * so the page cannot drift from the engine. Display only: the client never computes a score.
 */
export const PILLARS = Object.freeze([
  { id: 'loan', weight: config.weights.F },
  { id: 'harvest', weight: config.weights.P },
  { id: 'market', weight: config.weights.M },
  { id: 'wellbeing', weight: config.weights.W },
]);
