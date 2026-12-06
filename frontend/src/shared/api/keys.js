/** Every query key in one place so invalidation is exact. */
export const keys = {
  me: ['me'],
  taluks: ['taluks'],
  farmer: {
    self: ['farmer', 'self'],
    mitra: ['farmer', 'mitra'],
    status: ['farmer', 'checkin-status'],
    questions: ['farmer', 'questions'],
    scores: ['farmer', 'scores'],
    case: ['farmer', 'case'],
    documents: ['farmer', 'documents'],
    schemes: ['farmer', 'schemes'],
  },
  mitra: {
    self: ['mitra', 'self'],
    cases: (filters) => ['mitra', 'cases', filters],
    caseDetail: (id) => ['mitra', 'case', String(id)],
    farmers: (filters) => ['mitra', 'farmers', filters],
    farmer: (id) => ['mitra', 'farmer', String(id)],
    wellbeing: (id) => ['mitra', 'wellbeing', String(id)],
    tasks: ['mitra', 'tasks'],
    visits: ['mitra', 'visits'],
    checklist: ['mitra', 'checklist'],
    analytics: ['mitra', 'analytics'],
  },
  messages: (caseId) => ['messages', String(caseId)],
  notifications: ['notifications'],
};
