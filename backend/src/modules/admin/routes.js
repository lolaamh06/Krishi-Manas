import { idParam, route } from '../../lib/http.js';
import { applyAdvisory, previewAdvisory } from '../checkins/service.js';
import { setMitraApproval } from '../farmers/service.js';
import { assignWaitingFarmers } from '../mitras/assignment.js';
import { listTasks, listVisits } from '../mitras/work.js';
import { notify } from '../notifications/service.js';
import { buildAnalytics } from './analytics.js';
import {
  advisoryApplySchema,
  advisorySchema,
  analyticsQuery,
  approveMitraSchema,
  approveReassignmentSchema,
  auditQuery,
  broadcastPreviewSchema,
  broadcastSchema,
  capacitySchema,
  directReassignSchema,
  reassignmentQuery,
  rejectMitraSchema,
  rejectReassignmentSchema,
  settingsSchema,
} from './schema.js';
import {
  approveReassignment,
  createBroadcast,
  exportCsv,
  getMitraDetail,
  getSettings,
  listAudit,
  listBroadcasts,
  listReassignments,
  rejectReassignment,
  previewBroadcast,
  reassignFarmerDirect,
  reportSummary,
  updateMitraCapacity,
  updateSettings,
} from './service.js';

const admin = ['admin'];

function mitraDecision(approval) {
  return route({
    method: 'post',
    path: `/api/admin/mitras/:id/${approval === 'approved' ? 'approve' : 'reject'}`,
    roles: admin,
    body: approval === 'approved' ? approveMitraSchema : rejectMitraSchema,
    handler: (req, res) => {
      const id = idParam(req);
      setMitraApproval(req.ctx, req.user.id, id, approval, req.body.note);
      if (approval === 'approved') {
        notify(req.ctx, id, {
          kind: 'mitra_approved',
          title: 'Your application was approved',
          body: 'You can now receive farmers.',
        });
        assignWaitingFarmers(req.ctx);
      }
      res.status(204).end();
    },
  });
}

function csvRoute(kind) {
  return route({
    method: 'get',
    path: `/api/admin/reports/${kind}.csv`,
    roles: admin,
    handler: (req, res) => {
      res.type('text/csv');
      res.set('Content-Disposition', `attachment; filename="${kind}.csv"`);
      res.send(exportCsv(req.ctx, kind));
    },
  });
}

export function adminRoutes() {
  return [
    route({
      method: 'get',
      path: '/api/admin/settings',
      roles: admin,
      handler: (req, res) => res.json({ settings: getSettings(req.ctx) }),
    }),
    route({
      method: 'put',
      path: '/api/admin/settings',
      roles: admin,
      body: settingsSchema,
      handler: (req, res) => res.json({ settings: updateSettings(req.ctx, req.user.id, req.body) }),
    }),
    route({
      method: 'post',
      path: '/api/admin/weather-advisory/preview',
      roles: admin,
      body: advisorySchema,
      handler: (req, res) =>
        res.json(previewAdvisory(req.ctx, req.body.talukId, req.body.advisory)),
    }),
    route({
      method: 'post',
      path: '/api/admin/weather-advisory',
      roles: admin,
      body: advisoryApplySchema,
      handler: (req, res) =>
        res.json(applyAdvisory(req.ctx, req.user.id, req.body.talukId, req.body.advisory)),
    }),
    route({
      method: 'get',
      path: '/api/admin/reassignments',
      roles: admin,
      query: reassignmentQuery,
      handler: (req, res) =>
        res.json({ requests: listReassignments(req.ctx, req.parsedQuery.status) }),
    }),
    route({
      method: 'post',
      path: '/api/admin/reassignments/:id/approve',
      roles: admin,
      body: approveReassignmentSchema,
      handler: (req, res) =>
        res.json(approveReassignment(req.ctx, req.user, idParam(req), req.body)),
    }),
    route({
      method: 'post',
      path: '/api/admin/reassignments/:id/reject',
      roles: admin,
      body: rejectReassignmentSchema,
      handler: (req, res) => {
        rejectReassignment(req.ctx, req.user, idParam(req), req.body.note);
        res.status(204).end();
      },
    }),
    mitraDecision('approved'),
    mitraDecision('rejected'),
    route({
      method: 'get',
      path: '/api/admin/analytics',
      roles: admin,
      query: analyticsQuery,
      handler: (req, res) => res.json(buildAnalytics(req.ctx, req.user, req.parsedQuery)),
    }),
    route({
      method: 'post',
      path: '/api/admin/broadcasts',
      roles: admin,
      body: broadcastSchema,
      handler: (req, res) => res.status(201).json(createBroadcast(req.ctx, req.user, req.body)),
    }),
    route({
      method: 'post',
      path: '/api/admin/broadcasts/preview',
      roles: admin,
      body: broadcastPreviewSchema,
      handler: (req, res) => res.json(previewBroadcast(req.ctx, req.body)),
    }),
    route({
      method: 'get',
      path: '/api/admin/audit',
      roles: admin,
      query: auditQuery,
      handler: (req, res) => res.json(listAudit(req.ctx, req.parsedQuery)),
    }),
    route({
      method: 'get',
      path: '/api/admin/mitras/:id',
      roles: admin,
      handler: (req, res) => res.json(getMitraDetail(req.ctx, idParam(req))),
    }),
    route({
      method: 'patch',
      path: '/api/admin/mitras/:id',
      roles: admin,
      body: capacitySchema,
      handler: (req, res) =>
        res.json({
          mitra: updateMitraCapacity(req.ctx, req.user, idParam(req), req.body.capacity),
        }),
    }),
    route({
      method: 'post',
      path: '/api/admin/farmers/:id/reassign',
      roles: admin,
      body: directReassignSchema,
      handler: (req, res) =>
        res.json(reassignFarmerDirect(req.ctx, req.user, idParam(req), req.body)),
    }),
    route({
      method: 'get',
      path: '/api/admin/broadcasts',
      roles: admin,
      handler: (req, res) => res.json({ broadcasts: listBroadcasts(req.ctx) }),
    }),
    route({
      method: 'get',
      path: '/api/admin/reports',
      roles: admin,
      handler: (req, res) => res.json(reportSummary(req.ctx)),
    }),
    csvRoute('farmers'),
    csvRoute('cases'),
    csvRoute('mitras'),
    route({
      method: 'get',
      path: '/api/admin/visits',
      roles: admin,
      handler: (req, res) => res.json({ visits: listVisits(req.ctx) }),
    }),
    route({
      method: 'get',
      path: '/api/admin/mitras/:id/tasks',
      roles: admin,
      handler: (req, res) =>
        res.json({ tasks: listTasks(req.ctx, idParam(req), { includeDone: true }) }),
    }),
  ];
}
