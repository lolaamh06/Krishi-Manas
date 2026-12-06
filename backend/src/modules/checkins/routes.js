import { route } from '../../lib/http.js';
import { checkinSchema, scorePreviewSchema } from './schema.js';
import {
  checkinStatus,
  farmerHistory,
  farmerScoreView,
  previewScore,
  questionList,
  submitCheckin,
} from './service.js';

export function checkinRoutes() {
  return [
    route({
      method: 'get',
      path: '/api/farmers/me/checkin/questions',
      roles: ['farmer'],
      handler: (req, res) => res.json({ questions: questionList() }),
    }),
    route({
      method: 'get',
      path: '/api/farmers/me/checkin/status',
      roles: ['farmer'],
      handler: (req, res) => res.json(checkinStatus(req.ctx, req.user.id)),
    }),
    route({
      method: 'post',
      path: '/api/farmers/me/checkins',
      roles: ['farmer'],
      body: checkinSchema,
      handler: (req, res) => {
        const { checkinId, score } = submitCheckin(req.ctx, req.user.id, req.body.answers);
        res.status(201).json({ checkinId, score: farmerScoreView(score) });
      },
    }),
    route({
      method: 'get',
      path: '/api/farmers/me/scores',
      roles: ['farmer'],
      handler: (req, res) => res.json({ scores: farmerHistory(req.ctx, req.user.id) }),
    }),
    route({
      method: 'post',
      path: '/api/farmers/me/score-preview',
      roles: ['farmer'],
      body: scorePreviewSchema,
      handler: (req, res) => res.json(previewScore(req.ctx, req.user.id, req.body)),
    }),
  ];
}
