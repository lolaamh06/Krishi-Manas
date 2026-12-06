import { createContext } from '../../lib/context.js';
import { addDays, addMinutes, createManualClock } from '../../lib/time.js';
import { setSetting } from '../../lib/settings.js';
import { createUser, registerFarmer } from '../../modules/auth/service.js';
import {
  createBroadcast,
  approveReassignment,
  rejectReassignment,
} from '../../modules/admin/service.js';
import {
  acknowledgeCase,
  advanceCase,
  closeCaseByAdmin,
  raiseSos,
  runEscalation,
} from '../../modules/cases/service.js';
import { submitCheckin, verifyFacts } from '../../modules/checkins/service.js';
import { requestReassignment } from '../../modules/farmers/service.js';
import { postMessage } from '../../modules/messages/service.js';
import { createTask, recordVisit } from '../../modules/mitras/work.js';
import { setSchemeState } from '../../modules/schemes/service.js';
import { createRandom } from './random.js';
import { drawAnswers } from './profiles.js';

export const DEMO_PIN = '123456';
export const DEMO_PASSWORD = 'demo-password-1';
export const DEMO_ADMIN_EMAIL = 'admin@example.test';
const SEED_MARKER = 'seed.version';
const SEED_VERSION = 1;
const FARMERS = 120;
const WINDOW_WEEKS = 12;

const TALUK_WEIGHTS = [
  ['beed', 22],
  ['ashti', 12],
  ['georai', 12],
  ['ambajogai', 12],
  ['kaij', 8],
  ['parli', 10],
  ['majalgaon', 8],
  ['patoda', 6],
  ['shirur-kasar', 4],
  ['wadwani', 3],
  ['dharur', 3],
];

const MITRAS = [
  { slug: 'beed' },
  { slug: 'beed', capacity: 15 },
  { slug: 'ashti' },
  { slug: 'georai' },
  { slug: 'ambajogai' },
  { slug: 'kaij' },
  { slug: 'parli' },
  { slug: 'majalgaon', onDuty: false },
  { slug: 'patoda', pending: true },
  { slug: 'dharur', capacity: 12 },
];

const URGENT = {
  loanOverdue: 'd90_plus',
  harvest: 'failed',
  landAcres: 1.5,
  market: 'inactive',
  wellbeing1: 'yes',
  wellbeing2: 'yes',
  wellbeing3: 'no',
  wellbeing4: 'no',
  safety: 'no',
};

const pad = (n, width = 3) => String(n).padStart(width, '0');

/**
 * Loads the demo data through the real services, replaying 12 weeks on a movable clock so scores, cases,
 * notifications and messages carry realistic timestamps. Deterministic and idempotent. Synthetic data only.
 * @returns {{skipped: boolean, summary?: object}}
 */
export function seedDatabase(db, { now = new Date() } = {}) {
  const marker = db.prepare('SELECT 1 FROM settings WHERE key = ?').get(SEED_MARKER);
  if (marker) return { skipped: true };

  const end = new Date(now);
  const clock = createManualClock(addDays(end.toISOString(), -WINDOW_WEEKS * 7));
  const ctx = createContext({ db, clock, config: { bcryptRounds: 4 } });
  const random = createRandom(20260601);
  const at = (iso) => clock.set(iso);
  const endIso = end.toISOString();
  const startIso = clock.now().toISOString();

  const taluk = (slug) => db.prepare('SELECT id FROM taluks WHERE slug = ?').pluck().get(slug);
  const adminId = createUser(ctx, {
    role: 'admin',
    status: 'active',
    name: 'Sample Admin',
    lang: 'en',
    kind: 'email',
    identifier: DEMO_ADMIN_EMAIL,
    secret: DEMO_PASSWORD,
  });

  const mitraIds = MITRAS.map((spec, i) => {
    const id = createUser(ctx, {
      role: 'mitra',
      status: spec.pending ? 'pending' : 'active',
      name: `Sample Mitra ${pad(i + 1, 2)}`,
      lang: 'en',
      kind: 'email',
      identifier: `mitra${pad(i + 1, 2)}@example.test`,
      secret: DEMO_PASSWORD,
    });
    db.prepare(
      'INSERT INTO mitras (user_id, taluk_id, phone, approval, on_duty, capacity) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(
      id,
      taluk(spec.slug),
      `55590000${pad(i + 1, 2)}`,
      spec.pending ? 'pending' : 'approved',
      spec.onDuty === false ? 0 : 1,
      spec.capacity ?? 25,
    );
    return id;
  });

  // Farmers register over the first four weeks.
  const farmers = [];
  for (let i = 1; i <= FARMERS; i += 1) {
    const registeredAt = addMinutes(startIso, random.int(0, 27 * 24 * 60));
    farmers.push({
      n: i,
      registeredAt,
      slug: random.weighted(TALUK_WEIGHTS),
      land: Math.round((0.8 + random.next() * 8) * 10) / 10,
      profile: random.weighted([
        ['low', 70],
        ['mid', 22],
        ['high', 8],
      ]),
      lang: random.chance(0.3) ? 'hi' : 'en',
    });
  }
  farmers.sort((a, b) => a.registeredAt.localeCompare(b.registeredAt));
  farmers.forEach((f, i) => {
    f.n = i + 1;
  });
  // Pick scenario farmers from the low-risk group so the curated states are the only recent cases.
  const scenarioPool = farmers.filter((f) => f.profile === 'low');
  const SCENARIOS = [
    'open',
    'acknowledged',
    'contacted',
    'visited',
    'resolved',
    'escalated',
    'stalled',
    'closed',
    'sos',
    'safety',
  ];
  const scenario = new Map(SCENARIOS.map((name, i) => [scenarioPool[i * 3 + 1].n, name]));
  const scenarioCutoff = addDays(endIso, -5);

  // Timeline of everything that happens, replayed in time order. New case actions join the queue as cases open.
  const timeline = [];
  const push = (t, event) => timeline.push({ t, ...event });
  const byN = new Map();
  for (const f of farmers) {
    byN.set(f.n, f);
    push(f.registeredAt, { type: 'register', f });
  }
  for (const f of farmers) {
    for (
      let t = addMinutes(f.registeredAt, 60 * 3);
      t <= endIso;
      t = addDays(t, 14 + random.int(-1, 2))
    ) {
      if (scenario.has(f.n) && t > scenarioCutoff) continue;
      push(t, { type: 'checkin', f, answers: null });
    }
  }
  const minutesAgo = (m) => addMinutes(endIso, -m);
  const curated = (name, steps) => {
    const f =
      [...scenario].find(([, v]) => v === name) &&
      byN.get([...scenario].find(([, v]) => v === name)[0]);
    for (const [t, event] of steps) push(t, { ...event, f });
  };
  const note = (text) => ({ note: text });
  curated('open', [[minutesAgo(5), { type: 'checkin', answers: URGENT }]]);
  curated('acknowledged', [
    [minutesAgo(50), { type: 'checkin', answers: URGENT }],
    [minutesAgo(46), { type: 'action', action: 'acknowledge' }],
    [minutesAgo(30), { type: 'message', from: 'mitra', body: 'I will call you this afternoon.' }],
  ]);
  curated('contacted', [
    [minutesAgo(300), { type: 'checkin', answers: URGENT }],
    [minutesAgo(290), { type: 'action', action: 'acknowledge' }],
    [minutesAgo(240), { type: 'action', action: 'contacted' }],
    [
      minutesAgo(200),
      { type: 'message', from: 'farmer', body: 'Thank you, I am at home after 5 pm.' },
    ],
  ]);
  curated('visited', [
    [addDays(endIso, -2), { type: 'checkin', answers: URGENT }],
    [addMinutes(addDays(endIso, -2), 8), { type: 'action', action: 'acknowledge' }],
    [addMinutes(addDays(endIso, -2), 90), { type: 'action', action: 'contacted' }],
    [addDays(endIso, -1), { type: 'visit' }],
    [
      addMinutes(addDays(endIso, -1), 5),
      {
        type: 'action',
        action: 'visited',
        ...note('Visited the farm and checked the loan papers.'),
      },
    ],
  ]);
  curated('resolved', [
    [addDays(endIso, -3), { type: 'checkin', answers: URGENT }],
    [addMinutes(addDays(endIso, -3), 6), { type: 'action', action: 'acknowledge' }],
    [addMinutes(addDays(endIso, -3), 100), { type: 'action', action: 'contacted' }],
    [
      addMinutes(addDays(endIso, -2), 0),
      { type: 'action', action: 'visited', ...note('Met the family at home.') },
    ],
    [
      addMinutes(addDays(endIso, -1), 0),
      { type: 'action', action: 'resolved', ...note('Loan restructuring support arranged.') },
    ],
  ]);
  curated('escalated', [[minutesAgo(40), { type: 'checkin', answers: URGENT }]]);
  curated('stalled', [
    [minutesAgo(250), { type: 'checkin', answers: URGENT }],
    [minutesAgo(245), { type: 'action', action: 'acknowledge' }],
  ]);
  curated('closed', [
    [addDays(endIso, -2), { type: 'checkin', answers: URGENT }],
    [
      addDays(endIso, -1),
      { type: 'action', action: 'admin_close', ...note('Duplicate of an existing family visit.') },
    ],
  ]);
  curated('sos', [[minutesAgo(20), { type: 'sos' }]]);
  curated('safety', [
    [minutesAgo(180), { type: 'checkin', answers: { ...URGENT, safety: 'yes' } }],
    [minutesAgo(172), { type: 'action', action: 'acknowledge' }],
  ]);

  const reassignmentFarmers = farmers
    .filter((f) => f.profile !== 'low' && !scenario.has(f.n))
    .slice(0, 3);
  push(addDays(endIso, -9), {
    type: 'reassign_request',
    f: reassignmentFarmers[0],
    decide: 'approve',
    decideAt: addDays(endIso, -8),
  });
  push(addDays(endIso, -6), {
    type: 'reassign_request',
    f: reassignmentFarmers[1],
    decide: 'reject',
    decideAt: addDays(endIso, -5),
  });
  push(addDays(endIso, -1), { type: 'reassign_request', f: reassignmentFarmers[2], decide: null });
  farmers
    .filter((f) => f.profile === 'mid')
    .slice(0, 4)
    .forEach((f, i) => push(addDays(endIso, -(12 + i * 4)), { type: 'verify', f }));
  push(addDays(endIso, -6), { type: 'broadcast' });
  farmers.slice(0, 40).forEach((f, i) => push(addDays(endIso, -(i % 20)), { type: 'scheme', f }));

  const queue = [];
  const queueActions = (farmerId, openedAt) => {
    if (scenario.has(farmerByUserId.get(farmerId)?.n)) return;
    const c = db
      .prepare('SELECT id FROM cases WHERE farmer_id = ? AND opened_at = ?')
      .pluck()
      .get(farmerId, openedAt);
    if (!c) return;
    const t1 = addMinutes(openedAt, random.int(3, 14));
    queue.push({ t: t1, farmerId, caseId: c, action: 'acknowledge' });
    queue.push({
      t: addMinutes(t1, random.int(40, 180)),
      farmerId,
      caseId: c,
      action: 'contacted',
    });
    queue.push({
      t: addDays(t1, random.int(1, 2)),
      farmerId,
      caseId: c,
      action: 'visited',
      note: 'Visited and discussed options with the family.',
    });
    queue.push({
      t: addDays(t1, random.int(2, 4)),
      farmerId,
      caseId: c,
      action: 'resolved',
      note: 'Follow-up arranged and the situation has settled.',
    });
  };

  const byFarmerId = new Map();
  const farmerByUserId = new Map();
  const userFor = (id, role) => ({ id, role });
  const mitraOfCase = (caseId) =>
    db.prepare('SELECT mitra_id FROM cases WHERE id = ?').pluck().get(caseId);
  const openCaseId = (farmerId) =>
    db
      .prepare("SELECT id FROM cases WHERE farmer_id = ? AND status <> 'resolved'")
      .pluck()
      .get(farmerId);

  const runAction = (farmerId, caseId, action, text) => {
    if (!caseId) return;
    const row = db.prepare('SELECT status, mitra_id FROM cases WHERE id = ?').get(caseId);
    if (!row || row.status === 'resolved') return;
    if (action === 'admin_close')
      return closeCaseByAdmin(ctx, userFor(adminId, 'admin'), caseId, text);
    if (!row.mitra_id) return;
    const mitra = userFor(row.mitra_id, 'mitra');
    if (action === 'acknowledge') {
      if (row.status === 'open') acknowledgeCase(ctx, mitra, caseId);
      return;
    }
    const order = ['open', 'acknowledged', 'contacted', 'visited', 'resolved'];
    if (order.indexOf(row.status) < order.indexOf(action === 'resolve' ? 'resolved' : action)) {
      advanceCase(ctx, mitra, caseId, action === 'resolve' ? 'resolved' : action, text ?? null);
    }
  };

  const step = (event) => {
    at(event.t);
    const f = event.f;
    const id = f ? byFarmerId.get(f.n) : null;
    if (event.type === 'register') {
      const result = registerFarmer(ctx, {
        name: `Sample Farmer ${pad(f.n)}`,
        phone: `5550${pad(f.n, 6)}`,
        pin: DEMO_PIN,
        talukId: taluk(f.slug),
        village: `Sample Village ${String.fromCharCode(65 + (f.n % 12))}`,
        landAcres: f.land,
        preferredLang: f.lang,
        consentDataUse: true,
        consentMitraContact: true,
      });
      byFarmerId.set(f.n, result.id);
      farmerByUserId.set(result.id, f);
    } else if (event.type === 'checkin') {
      const answers = event.answers ?? drawAnswers(random, f.profile, f.land);
      const before = db.prepare('SELECT COUNT(*) FROM cases WHERE farmer_id = ?').pluck().get(id);
      submitCheckin(ctx, id, answers);
      const after = db.prepare('SELECT COUNT(*) FROM cases WHERE farmer_id = ?').pluck().get(id);
      if (after > before) queueActions(id, ctx.now());
    } else if (event.type === 'sos') {
      raiseSos(ctx, id);
    } else if (event.type === 'action') {
      runAction(
        id,
        openCaseId(id) ??
          db.prepare('SELECT id FROM cases WHERE farmer_id = ? ORDER BY id DESC').pluck().get(id),
        event.action,
        event.note,
      );
    } else if (event.type === 'message') {
      const caseId = openCaseId(id);
      const sender =
        event.from === 'farmer' ? userFor(id, 'farmer') : userFor(mitraOfCase(caseId), 'mitra');
      postMessage(ctx, sender, caseId, { body: event.body });
    } else if (event.type === 'visit') {
      const caseId = openCaseId(id);
      recordVisit(ctx, mitraOfCase(caseId), id, {
        outcome: 'met',
        notes: 'Met the farmer at the farm and went through the checklist.',
        checklist: [
          { id: 1, done: true },
          { id: 2, done: true },
          { id: 5, done: true },
        ],
        caseId,
      });
    } else if (event.type === 'reassign_request') {
      requestReassignment(ctx, id, 'The Mitra is far from my village.');
      const requestId = db
        .prepare('SELECT id FROM reassignment_requests WHERE farmer_id = ? ORDER BY id DESC')
        .pluck()
        .get(id);
      if (event.decide)
        queue.push({ t: event.decideAt, kind: 'decide', requestId, decision: event.decide });
    } else if (event.type === 'verify') {
      const mitraId = db
        .prepare('SELECT mitra_id FROM assignments WHERE farmer_id = ? AND ended_at IS NULL')
        .pluck()
        .get(id);
      if (mitraId)
        verifyFacts(ctx, mitraId, id, {
          facts: { loanOverdue: 'd90_plus' },
          note: 'Checked the bank letter at the visit.',
        });
    } else if (event.type === 'broadcast') {
      createBroadcast(ctx, userFor(adminId, 'admin'), {
        audience: 'all',
        message: 'Reminder: please complete your fortnightly check-in in the app.',
      });
    } else if (event.type === 'scheme') {
      setSchemeState(
        ctx,
        id,
        random.pick(['income-support', 'crop-insurance', 'loan-relief', 'crop-damage-relief']),
        random.chance(0.35) ? 'applied' : 'interested',
      );
    }
  };

  const stepQueued = (item) => {
    at(item.t);
    if (item.kind === 'decide') {
      const admin = userFor(adminId, 'admin');
      try {
        if (item.decision === 'approve') approveReassignment(ctx, admin, item.requestId, {});
        else rejectReassignment(ctx, admin, item.requestId, 'Your Mitra covers your village.');
      } catch {
        /* no other Mitra was available; the request stays pending */
      }
      return;
    }
    const caseId = db.prepare('SELECT id FROM cases WHERE id = ?').pluck().get(item.caseId);
    runAction(item.farmerId, caseId, item.action, item.note);
  };

  timeline.sort((a, b) => a.t.localeCompare(b.t));
  let i = 0;
  db.transaction(() => {
    while (i < timeline.length || queue.length) {
      queue.sort((a, b) => a.t.localeCompare(b.t));
      const nextQueued = queue[0];
      const nextEvent = timeline[i];
      if (nextQueued && nextQueued.t <= endIso && (!nextEvent || nextQueued.t <= nextEvent.t)) {
        stepQueued(queue.shift());
      } else if (nextEvent) {
        step(nextEvent);
        i += 1;
      } else {
        break;
      }
    }
    at(endIso);
    runEscalation(ctx);
    for (const [n, name] of scenario) {
      const farmerId = byFarmerId.get(n);
      const caseId = db
        .prepare('SELECT id FROM cases WHERE farmer_id = ? ORDER BY id DESC')
        .pluck()
        .get(farmerId);
      if (name === 'visited') {
        createTask(ctx, db.prepare('SELECT mitra_id FROM cases WHERE id = ?').pluck().get(caseId), {
          title: 'Call back after the visit',
          dueAt: addDays(endIso, 2),
          farmerId,
        });
      }
    }
    for (const id of mitraIds.filter((_, idx) => !MITRAS[idx].pending)) {
      createTask(ctx, id, {
        title: 'Review farmers due for a check-in',
        dueAt: addDays(endIso, 1),
      });
    }
    setSetting(ctx, SEED_MARKER, SEED_VERSION, adminId);
  })();

  const count = (table) => db.prepare(`SELECT COUNT(*) FROM ${table}`).pluck().get();
  return {
    skipped: false,
    summary: {
      taluks: count('taluks'),
      mitras: count('mitras'),
      farmers: count('farmers'),
      checkins: count('checkins'),
      scores: count('scores'),
      cases: count('cases'),
      notifications: count('notifications'),
      messages: count('messages'),
      reassignments: count('reassignment_requests'),
    },
  };
}
