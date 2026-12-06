import { z } from 'zod';
import { idParam, route } from '../../lib/http.js';
import { eventsAfter, listNotifications, markAllRead, markRead } from './service.js';

const all = ['farmer', 'mitra', 'admin'];

const listQuery = z.object({
  unread: z.enum(['true', 'false']).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  before: z.coerce.number().int().positive().optional(),
});

function writeEvent(res, row) {
  res.write(`id: ${row.id}\nevent: notification\ndata: ${JSON.stringify(row)}\n\n`);
}

/** Server-Sent Events: replays anything after Last-Event-ID, then streams new notifications and heartbeats. */
function stream(req, res) {
  const { ctx, user } = req;
  const lastId = Number(req.get('last-event-id') ?? req.query.lastEventId ?? 0) || 0;
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-store',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  res.write('retry: 3000\n\n');
  const sent = new Set();
  const send = (row) => {
    if (sent.has(row.id)) return;
    sent.add(row.id);
    writeEvent(res, row);
  };
  const listener = (row) => send(row);
  ctx.bus.on(`user:${user.id}`, listener);
  for (const row of eventsAfter(ctx, user.id, lastId)) send(row);
  const heartbeat = setInterval(() => res.write(': heartbeat\n\n'), ctx.config.heartbeatMs);
  req.on('close', () => {
    clearInterval(heartbeat);
    ctx.bus.off(`user:${user.id}`, listener);
  });
}

export function notificationRoutes() {
  return [
    route({
      method: 'get',
      path: '/api/notifications',
      roles: all,
      query: listQuery,
      handler: (req, res) =>
        res.json(
          listNotifications(req.ctx, req.user.id, {
            unreadOnly: req.parsedQuery.unread === 'true',
            limit: req.parsedQuery.limit,
            before: req.parsedQuery.before,
          }),
        ),
    }),
    route({
      method: 'post',
      path: '/api/notifications/read-all',
      roles: all,
      handler: (req, res) => {
        markAllRead(req.ctx, req.user.id);
        res.status(204).end();
      },
    }),
    route({
      method: 'post',
      path: '/api/notifications/:id/read',
      roles: all,
      handler: (req, res) => {
        markRead(req.ctx, req.user.id, idParam(req));
        res.status(204).end();
      },
    }),
    route({ method: 'get', path: '/api/events', roles: all, handler: stream }),
  ];
}
