import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { ZodError } from 'zod';
import { HttpError } from './lib/http.js';
import { csrfMiddleware, requireRoles, sessionMiddleware } from './middleware/auth.js';
import { createPublicRouter } from './modules/public/index.js';
import { buildRoutes } from './routes.js';

function validator(source, target) {
  return (req, res, next) => {
    const parsed = source.safeParse(target === 'body' ? req.body : req.query);
    if (!parsed.success) {
      const first = parsed.error.issues.slice(0, 3).map((issue) => {
        const where = issue.path.join('.') || 'request';
        return issue.code === 'unrecognized_keys'
          ? `Unknown field: ${issue.keys.join(', ')}`
          : `${where}: ${issue.message}`;
      });
      return next(new HttpError(400, 'validation_error', first.join('; ')));
    }
    if (target === 'body') req.body = parsed.data;
    else req.parsedQuery = parsed.data;
    return next();
  };
}

function mount(app, definition) {
  const chain = [];
  if (definition.roles !== 'public') chain.push(requireRoles(definition.roles));
  chain.push(...(definition.middleware ?? []));
  if (definition.query) chain.push(validator(definition.query, 'query'));
  if (definition.body) chain.push(validator(definition.body, 'body'));
  app[definition.method](definition.path, ...chain, definition.handler);
}

/**
 * Builds the Express app. Without a context only the health check and the public demo are mounted;
 * with one, the whole API is.
 * @param {{ctx?: ReturnType<import('./lib/context.js').createContext>}} [options]
 */
export function createApp({ ctx } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          frameAncestors: ["'none'"],
        },
      },
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'krishimanas-api' });
  });

  app.use('/api/public', createPublicRouter());

  if (ctx) {
    app.locals.ctx = ctx;
    app.use((req, res, next) => {
      req.ctx = ctx;
      next();
    });
    app.use(sessionMiddleware(ctx));
    app.use('/api', csrfMiddleware);
    const routes = buildRoutes(ctx);
    app.locals.routes = routes;
    for (const definition of routes) mount(app, definition);
  }

  app.use((req, res) => {
    res.status(404).json({ error: { code: 'not_found', message: 'Resource not found' } });
  });

  // Express identifies an error handler by its four parameters.
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    if (error instanceof HttpError) {
      return res.status(error.status).json({ error: { code: error.code, message: error.message } });
    }
    if (error instanceof ZodError) {
      return res
        .status(400)
        .json({ error: { code: 'validation_error', message: 'Invalid request' } });
    }
    const status = error.status || error.statusCode || 500;
    const serverFault = status >= 500;
    if (serverFault) console.error(error);
    return res.status(status).json({
      error: {
        code: serverFault ? 'internal_error' : 'bad_request',
        message: serverFault ? 'Something went wrong' : 'The request could not be processed',
      },
    });
  });

  return app;
}
