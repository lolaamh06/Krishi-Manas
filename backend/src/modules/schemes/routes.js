import { z } from 'zod';
import { route } from '../../lib/http.js';
import { listSchemes, listSchemesForFarmer, setSchemeState } from './service.js';

const stateSchema = z.object({ state: z.enum(['interested', 'applied', 'none']) }).strict();
const langQuery = z.object({ lang: z.enum(['en', 'hi']).optional() });

export function schemeRoutes() {
  return [
    route({
      method: 'get',
      path: '/api/schemes',
      roles: ['farmer', 'mitra', 'admin'],
      query: langQuery,
      handler: (req, res) => {
        const lang = req.parsedQuery.lang ?? 'en';
        const schemes =
          req.user.role === 'farmer'
            ? listSchemesForFarmer(req.ctx, req.user.id, lang)
            : listSchemes(req.ctx, lang);
        res.json({ sampleNotice: 'Sample definitions. Verify before real use.', schemes });
      },
    }),
    route({
      method: 'put',
      path: '/api/farmers/me/schemes/:slug',
      roles: ['farmer'],
      body: stateSchema,
      handler: (req, res) => {
        setSchemeState(req.ctx, req.user.id, req.params.slug, req.body.state);
        res.status(204).end();
      },
    }),
  ];
}
