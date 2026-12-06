import multer from 'multer';
import { z } from 'zod';
import { HttpError, badRequest, idParam, route } from '../../lib/http.js';
import {
  deleteDocument,
  DOCUMENT_TYPES,
  documentFile,
  listDocuments,
  MAX_BYTES,
  storeDocument,
} from './service.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
});

function acceptFile(req, res, next) {
  upload.single('file')(req, res, (error) => {
    if (error?.code === 'LIMIT_FILE_SIZE') {
      return next(new HttpError(413, 'file_too_large', 'The file is larger than 5 MB'));
    }
    if (error) return next(badRequest('The upload could not be read'));
    return next();
  });
}

const typeSchema = z.enum(DOCUMENT_TYPES);

export function documentRoutes() {
  return [
    route({
      method: 'post',
      path: '/api/farmers/me/documents',
      roles: ['farmer'],
      middleware: [acceptFile],
      handler: (req, res) => {
        if (!req.file) throw badRequest('Attach one file in the "file" field');
        const type = typeSchema.safeParse(req.body?.type ?? 'other');
        if (!type.success) throw badRequest('Unknown document type');
        res.status(201).json(storeDocument(req.ctx, req.user.id, req.file, type.data));
      },
    }),
    route({
      method: 'get',
      path: '/api/farmers/me/documents',
      roles: ['farmer'],
      handler: (req, res) => res.json({ documents: listDocuments(req.ctx, req.user, req.user.id) }),
    }),
    route({
      method: 'delete',
      path: '/api/farmers/me/documents/:id',
      roles: ['farmer'],
      handler: (req, res) => {
        deleteDocument(req.ctx, req.user, idParam(req));
        res.status(204).end();
      },
    }),
    route({
      method: 'get',
      path: '/api/farmers/:id/documents',
      roles: ['mitra', 'admin'],
      handler: (req, res) =>
        res.json({ documents: listDocuments(req.ctx, req.user, idParam(req)) }),
    }),
    route({
      method: 'get',
      path: '/api/documents/:id/file',
      roles: ['farmer', 'mitra', 'admin'],
      handler: (req, res) => {
        const { file, mime, name } = documentFile(req.ctx, req.user, idParam(req));
        res.type(mime);
        res.set('Content-Disposition', `attachment; filename="${encodeURIComponent(name)}"`);
        res.set('X-Content-Type-Options', 'nosniff');
        res.sendFile(file);
      },
    }),
  ];
}
