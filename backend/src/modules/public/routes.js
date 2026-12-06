import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { scoreDemoSchema } from './schema.js';
import { scoreDemo } from './service.js';

export const DEMO_LIMIT_PER_MINUTE = 20;

/** Public, anonymous routes. No cookies, no storage, no request bodies in logs. */
export function createPublicRouter() {
  const router = Router();

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  const limiter = rateLimit({
    windowMs: 60_000,
    limit: DEMO_LIMIT_PER_MINUTE,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        error: {
          code: 'rate_limited',
          message: 'Too many requests. Please wait a minute and try again.',
        },
      });
    },
  });

  router.post('/score-demo', limiter, (req, res) => {
    const parsed = scoreDemoSchema.safeParse(req.body);
    if (!parsed.success) {
      const fields = [
        ...new Set(
          parsed.error.issues.flatMap((issue) =>
            issue.code === 'unrecognized_keys' ? issue.keys : [issue.path.join('.') || 'body'],
          ),
        ),
      ];
      return res.status(400).json({
        error: {
          code: 'validation_error',
          message: `Invalid or unknown fields: ${fields.join(', ')}`,
        },
      });
    }
    return res.json(scoreDemo(parsed.data));
  });

  return router;
}
