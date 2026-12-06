import { idParam, route } from '../../lib/http.js';
import { postMessageSchema } from './schema.js';
import { listMessages, postMessage } from './service.js';

const all = ['farmer', 'mitra', 'admin'];

export function messageRoutes() {
  return [
    route({
      method: 'get',
      path: '/api/cases/:id/messages',
      roles: all,
      handler: (req, res) => res.json({ messages: listMessages(req.ctx, req.user, idParam(req)) }),
    }),
    route({
      method: 'post',
      path: '/api/cases/:id/messages',
      roles: all,
      body: postMessageSchema,
      handler: (req, res) =>
        res.status(201).json(postMessage(req.ctx, req.user, idParam(req), req.body)),
    }),
  ];
}
