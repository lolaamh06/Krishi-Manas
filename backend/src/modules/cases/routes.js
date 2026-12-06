import { idParam, route } from '../../lib/http.js';
import { caseListQuery, noteSchema, requiredNoteSchema } from './schema.js';
import {
  acknowledgeCase,
  advanceCase,
  closeCaseByAdmin,
  farmerCaseStatus,
  getCaseDetail,
  listCases,
  raiseSos,
} from './service.js';

const staff = ['mitra', 'admin'];

function advance(to) {
  return route({
    method: 'post',
    path: `/api/cases/:id/${to === 'resolved' ? 'resolve' : to}`,
    roles: ['mitra'],
    body: noteSchema,
    handler: (req, res) => {
      const row = advanceCase(req.ctx, req.user, idParam(req), to, req.body.note);
      res.json({ id: row.id, status: row.status });
    },
  });
}

export function caseRoutes() {
  return [
    route({
      method: 'post',
      path: '/api/farmers/me/sos',
      roles: ['farmer'],
      handler: (req, res) => {
        const outcome = raiseSos(req.ctx, req.user.id);
        res.status(outcome.created ? 201 : 200).json(farmerCaseStatus(req.ctx, req.user.id));
      },
    }),
    route({
      method: 'get',
      path: '/api/farmers/me/case',
      roles: ['farmer'],
      handler: (req, res) => res.json(farmerCaseStatus(req.ctx, req.user.id)),
    }),
    route({
      method: 'get',
      path: '/api/cases',
      roles: staff,
      query: caseListQuery,
      handler: (req, res) => res.json(listCases(req.ctx, req.user, req.parsedQuery)),
    }),
    route({
      method: 'get',
      path: '/api/cases/:id',
      roles: staff,
      handler: (req, res) => res.json({ case: getCaseDetail(req.ctx, req.user, idParam(req)) }),
    }),
    route({
      method: 'post',
      path: '/api/cases/:id/acknowledge',
      roles: ['mitra'],
      handler: (req, res) => {
        const row = acknowledgeCase(req.ctx, req.user, idParam(req));
        res.json({ id: row.id, status: row.status });
      },
    }),
    advance('contacted'),
    advance('visited'),
    advance('resolved'),
    route({
      method: 'post',
      path: '/api/admin/cases/:id/acknowledge',
      roles: ['admin'],
      handler: (req, res) => {
        const row = acknowledgeCase(req.ctx, req.user, idParam(req));
        res.json({ id: row.id, status: row.status });
      },
    }),
    route({
      method: 'post',
      path: '/api/admin/cases/:id/close',
      roles: ['admin'],
      body: requiredNoteSchema,
      handler: (req, res) => {
        const row = closeCaseByAdmin(req.ctx, req.user, idParam(req), req.body.note);
        res.json({ id: row.id, status: row.status });
      },
    }),
  ];
}
