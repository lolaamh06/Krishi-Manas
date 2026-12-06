import express from 'express';
import { createPublicRouter } from './modules/public/index.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'krishimanas-api' });
  });

  app.use('/api/public', createPublicRouter());

  app.use((req, res) => {
    res.status(404).json({ error: { code: 'not_found', message: 'Resource not found' } });
  });

  // Express identifies an error handler by its four parameters.
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    const status = error.status || error.statusCode || 500;
    const serverFault = status >= 500;
    if (serverFault) console.error(error);
    res.status(status).json({
      error: {
        code: serverFault ? 'internal_error' : 'bad_request',
        message: serverFault ? 'Something went wrong' : 'The request could not be processed',
      },
    });
  });

  return app;
}
