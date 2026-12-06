import { audit } from '../../lib/audit.js';
import { notify, notifyAdmins } from '../notifications/service.js';

export const DEFAULT_CAPACITY = 25;

function distance(a, b) {
  if (a.lat == null || b.lat == null) return Number.POSITIVE_INFINITY;
  const dLat = a.lat - b.lat;
  const dLng = (a.lng - b.lng) * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
  return Math.hypot(dLat, dLng);
}

/**
 * Taluks in the order a farmer's taluk should be searched: the taluk itself, then rings of neighbours
 * (breadth-first over adjacency), nearest centroid first inside a ring, then by slug.
 * @param {Array<{id:number, slug:string, lat:number|null, lng:number|null}>} taluks
 * @param {Array<[number, number]>} edges adjacency pairs
 * @param {number} startId
 * @returns {number[]} taluk ids; `[0]` is the start taluk
 */
export function searchOrder(taluks, edges, startId) {
  const byId = new Map(taluks.map((t) => [t.id, t]));
  const neighbours = new Map(taluks.map((t) => [t.id, new Set()]));
  for (const [a, b] of edges) neighbours.get(a)?.add(b);
  const seen = new Set([startId]);
  const order = [startId];
  let ring = [startId];
  while (ring.length) {
    const next = [];
    for (const id of ring) {
      for (const other of neighbours.get(id)) {
        if (!seen.has(other)) {
          seen.add(other);
          next.push(other);
        }
      }
    }
    const origin = byId.get(startId);
    next.sort(
      (a, b) =>
        distance(origin, byId.get(a)) - distance(origin, byId.get(b)) ||
        byId.get(a).slug.localeCompare(byId.get(b).slug),
    );
    order.push(...next);
    ring = next;
  }
  return order;
}

/** Approved, active, on-duty Mitras of one taluk with room, best first (fewest open cases, then farmers, then oldest). */
export function eligibleMitras(db, talukId, { excludeMitraId = null } = {}) {
  return db
    .prepare(
      `SELECT m.user_id AS id, m.capacity,
         (SELECT COUNT(*) FROM assignments a WHERE a.mitra_id = m.user_id AND a.ended_at IS NULL) AS farmers,
         (SELECT COUNT(*) FROM cases c JOIN assignments a ON a.farmer_id = c.farmer_id AND a.ended_at IS NULL
            WHERE a.mitra_id = m.user_id AND c.status <> 'resolved') AS open_cases
       FROM mitras m JOIN users u ON u.id = m.user_id
       WHERE m.taluk_id = ? AND m.approval = 'approved' AND m.active = 1 AND m.on_duty = 1
         AND u.status = 'active' AND m.user_id IS NOT ?
       ORDER BY open_cases, farmers, m.user_id`,
    )
    .all(talukId, excludeMitraId)
    .filter((m) => m.farmers < m.capacity);
}

/**
 * Picks a Mitra for a taluk: same taluk first, then the nearest taluk (flagged out of taluk), else none.
 * @returns {{mitraId:number, outOfTaluk:boolean}|null}
 */
export function chooseMitra(db, talukId, options = {}) {
  const taluks = db.prepare('SELECT id, slug, lat, lng FROM taluks').all();
  const edges = db.prepare('SELECT taluk_id, neighbour_id FROM taluk_adjacency').raw().all();
  const order = searchOrder(taluks, edges, talukId);
  for (const [index, id] of order.entries()) {
    const found = eligibleMitras(db, id, options)[0];
    if (found) return { mitraId: found.id, outOfTaluk: index > 0 };
  }
  return null;
}

/**
 * Assigns (or reassigns) a farmer. Ends the current assignment, keeps it as history, and notifies the new Mitra.
 * With no eligible Mitra the farmer is left unassigned and every admin is notified.
 */
export function assignFarmer(
  ctx,
  farmerId,
  reason,
  { excludeMitraId = null, mitraId = null, quiet = false } = {},
) {
  const farmer = ctx.db
    .prepare(
      'SELECT f.taluk_id, u.name FROM farmers f JOIN users u ON u.id = f.user_id WHERE f.user_id = ?',
    )
    .get(farmerId);
  const choice = mitraId
    ? { mitraId, outOfTaluk: false }
    : chooseMitra(ctx.db, farmer.taluk_id, { excludeMitraId });
  if (!choice) {
    if (!quiet) {
      notifyAdmins(ctx, {
        kind: 'unassigned_farmer',
        title: 'Farmer without a Mitra',
        body: `${farmer.name} has no Mitra: none is available in or near their taluk.`,
      });
    }
    return null;
  }
  ctx.db
    .prepare('UPDATE assignments SET ended_at = ? WHERE farmer_id = ? AND ended_at IS NULL')
    .run(ctx.now(), farmerId);
  ctx.db
    .prepare(
      'INSERT INTO assignments (farmer_id, mitra_id, out_of_taluk, reason, started_at) VALUES (?, ?, ?, ?, ?)',
    )
    .run(farmerId, choice.mitraId, choice.outOfTaluk ? 1 : 0, reason, ctx.now());
  notify(ctx, choice.mitraId, {
    kind: 'new_farmer',
    title: 'New farmer assigned',
    body: `${farmer.name} is now assigned to you.`,
    sms: 'KrishiManas: a new farmer was assigned to you. Open the app.',
  });
  if (choice.outOfTaluk) {
    notifyAdmins(ctx, {
      kind: 'out_of_taluk',
      title: 'Farmer assigned outside their taluk',
      body: `${farmer.name} was assigned to a Mitra from a nearby taluk.`,
    });
  }
  audit(ctx, null, 'farmer.assigned', 'user', farmerId, { mitraId: choice.mitraId, reason });
  return choice;
}

/** Tries to assign every farmer who currently has no Mitra, for example after a Mitra is approved. */
export function assignWaitingFarmers(ctx) {
  const waiting = ctx.db
    .prepare(
      `SELECT f.user_id FROM farmers f
       WHERE NOT EXISTS (SELECT 1 FROM assignments a WHERE a.farmer_id = f.user_id AND a.ended_at IS NULL)
       ORDER BY f.user_id`,
    )
    .pluck()
    .all();
  return waiting.filter((id) => assignFarmer(ctx, id, 'waiting_list', { quiet: true })).length;
}
