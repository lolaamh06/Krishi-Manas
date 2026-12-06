import { idParam, route } from '../../lib/http.js';
import {
  farmerListQuery,
  mitraListQuery,
  reassignmentRequestSchema,
  updateFarmerSchema,
} from './schema.js';
import {
  getFarmerDetail,
  getFarmerMitra,
  getFarmerSelf,
  getWellbeingDetail,
  listFarmers,
  listMitras,
  requestReassignment,
  updateFarmerSelf,
} from './service.js';

function talukList(ctx, withCounts) {
  const rows = ctx.db
    .prepare('SELECT id, slug, name, lat, lng, weather FROM taluks ORDER BY id')
    .all();
  return rows.map((t) => ({
    id: t.id,
    slug: t.slug,
    name: t.name,
    centroid: t.lat === null ? null : { lat: t.lat, lng: t.lng, approximate: true },
    ...(withCounts
      ? {
          weather: t.weather,
          farmers: ctx.db
            .prepare('SELECT COUNT(*) FROM farmers WHERE taluk_id = ?')
            .pluck()
            .get(t.id),
          mitras: ctx.db
            .prepare("SELECT COUNT(*) FROM mitras WHERE taluk_id = ? AND approval = 'approved'")
            .pluck()
            .get(t.id),
        }
      : {}),
  }));
}

export function farmerRoutes() {
  return [
    route({
      method: 'get',
      path: '/api/public/taluks',
      roles: 'public',
      handler: (req, res) => res.json({ taluks: talukList(req.ctx, false) }),
    }),
    route({
      method: 'get',
      path: '/api/farmers/me',
      roles: ['farmer'],
      handler: (req, res) => res.json({ farmer: getFarmerSelf(req.ctx, req.user.id) }),
    }),
    route({
      method: 'patch',
      path: '/api/farmers/me',
      roles: ['farmer'],
      body: updateFarmerSchema,
      handler: (req, res) => res.json({ farmer: updateFarmerSelf(req.ctx, req.user.id, req.body) }),
    }),
    route({
      method: 'get',
      path: '/api/farmers/me/mitra',
      roles: ['farmer'],
      handler: (req, res) => res.json({ mitra: getFarmerMitra(req.ctx, req.user.id) }),
    }),
    route({
      method: 'post',
      path: '/api/farmers/me/reassignment-requests',
      roles: ['farmer'],
      body: reassignmentRequestSchema,
      handler: (req, res) => {
        const result = requestReassignment(req.ctx, req.user.id, req.body.reason);
        res.status(result.created ? 201 : 200).json(result);
      },
    }),
    route({
      method: 'get',
      path: '/api/admin/farmers',
      roles: ['admin'],
      query: farmerListQuery,
      handler: (req, res) => res.json(listFarmers(req.ctx, req.user, req.parsedQuery)),
    }),
    route({
      method: 'get',
      path: '/api/admin/farmers/:id',
      roles: ['admin'],
      handler: (req, res) => res.json({ farmer: getFarmerDetail(req.ctx, req.user, idParam(req)) }),
    }),
    route({
      method: 'get',
      path: '/api/admin/farmers/:id/wellbeing',
      roles: ['admin'],
      handler: (req, res) => res.json(getWellbeingDetail(req.ctx, req.user, idParam(req))),
    }),
    route({
      method: 'get',
      path: '/api/admin/mitras',
      roles: ['admin'],
      query: mitraListQuery,
      handler: (req, res) => res.json(listMitras(req.ctx, req.parsedQuery)),
    }),
    route({
      method: 'get',
      path: '/api/admin/taluks',
      roles: ['admin'],
      handler: (req, res) => res.json({ taluks: talukList(req.ctx, true) }),
    }),
  ];
}
