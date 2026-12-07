import { idParam, route } from '../../lib/http.js';
import { buildAnalytics } from '../admin/analytics.js';
import { verifySchema } from '../checkins/schema.js';
import { verifyFacts } from '../checkins/service.js';
import { farmerListQuery } from '../farmers/schema.js';
import {
  getFarmerDetail,
  getMitraSelf,
  getWellbeingDetail,
  listFarmers,
  requestReassignmentByMitra,
  updateMitraSelf,
} from '../farmers/service.js';
import {
  mitraReassignmentSchema,
  taskCreateSchema,
  taskUpdateSchema,
  updateMitraSchema,
  visitSchema,
} from './schema.js';
import {
  createTask,
  listChecklist,
  listTasks,
  listVisits,
  recordVisit,
  updateTask,
} from './work.js';

export function mitraRoutes() {
  return [
    route({
      method: 'post',
      path: '/api/mitras/me/farmers/:id/reassignment-requests',
      roles: ['mitra'],
      body: mitraReassignmentSchema,
      handler: (req, res) => {
        const result = requestReassignmentByMitra(
          req.ctx,
          req.user.id,
          idParam(req),
          req.body.reason,
        );
        res.status(result.created ? 201 : 200).json(result);
      },
    }),
    route({
      method: 'get',
      path: '/api/mitras/me',
      roles: ['mitra'],
      handler: (req, res) => res.json({ mitra: getMitraSelf(req.ctx, req.user.id) }),
    }),
    route({
      method: 'patch',
      path: '/api/mitras/me',
      roles: ['mitra'],
      body: updateMitraSchema,
      handler: (req, res) => res.json({ mitra: updateMitraSelf(req.ctx, req.user.id, req.body) }),
    }),
    route({
      method: 'get',
      path: '/api/mitras/me/farmers',
      roles: ['mitra'],
      query: farmerListQuery,
      handler: (req, res) => res.json(listFarmers(req.ctx, req.user, req.parsedQuery)),
    }),
    route({
      method: 'get',
      path: '/api/mitras/me/farmers/:id',
      roles: ['mitra'],
      handler: (req, res) => res.json({ farmer: getFarmerDetail(req.ctx, req.user, idParam(req)) }),
    }),
    route({
      method: 'get',
      path: '/api/mitras/me/farmers/:id/wellbeing',
      roles: ['mitra'],
      handler: (req, res) => res.json(getWellbeingDetail(req.ctx, req.user, idParam(req))),
    }),
    route({
      method: 'post',
      path: '/api/mitras/me/farmers/:id/verify',
      roles: ['mitra'],
      body: verifySchema,
      handler: (req, res) => {
        const outcome = verifyFacts(req.ctx, req.user.id, idParam(req), req.body);
        res.status(201).json({ recomputed: Boolean(outcome), score: outcome?.after.final ?? null });
      },
    }),
    route({
      method: 'get',
      path: '/api/mitras/me/analytics',
      roles: ['mitra'],
      handler: (req, res) => res.json(buildAnalytics(req.ctx, req.user)),
    }),
    route({
      method: 'get',
      path: '/api/mitras/me/checklist',
      roles: ['mitra'],
      handler: (req, res) => res.json({ items: listChecklist(req.ctx) }),
    }),
    route({
      method: 'get',
      path: '/api/mitras/me/tasks',
      roles: ['mitra'],
      handler: (req, res) =>
        res.json({
          tasks: listTasks(req.ctx, req.user.id, { includeDone: req.query.includeDone === 'true' }),
        }),
    }),
    route({
      method: 'post',
      path: '/api/mitras/me/tasks',
      roles: ['mitra'],
      body: taskCreateSchema,
      handler: (req, res) => res.status(201).json(createTask(req.ctx, req.user.id, req.body)),
    }),
    route({
      method: 'patch',
      path: '/api/mitras/me/tasks/:id',
      roles: ['mitra'],
      body: taskUpdateSchema,
      handler: (req, res) => {
        updateTask(req.ctx, req.user.id, idParam(req), req.body);
        res.status(204).end();
      },
    }),
    route({
      method: 'get',
      path: '/api/mitras/me/visits',
      roles: ['mitra'],
      handler: (req, res) => res.json({ visits: listVisits(req.ctx, { mitraId: req.user.id }) }),
    }),
    route({
      method: 'post',
      path: '/api/mitras/me/farmers/:id/visits',
      roles: ['mitra'],
      body: visitSchema,
      handler: (req, res) =>
        res.status(201).json(recordVisit(req.ctx, req.user.id, idParam(req), req.body)),
    }),
  ];
}
