import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { HttpError, badRequest, forbidden, notFound } from '../../lib/http.js';
import { audit } from '../../lib/audit.js';
import { assertAssigned } from '../checkins/service.js';

export const MAX_BYTES = 5 * 1024 * 1024;
export const MAX_DOCUMENTS = 20;
export const DOCUMENT_TYPES = ['land_record', 'loan_document', 'crop_insurance', 'other'];

const SIGNATURES = {
  'application/pdf': { ext: '.pdf', magic: Buffer.from('%PDF') },
  'image/png': { ext: '.png', magic: Buffer.from([0x89, 0x50, 0x4e, 0x47]) },
  'image/jpeg': { ext: '.jpg', magic: Buffer.from([0xff, 0xd8, 0xff]) },
};

export const ALLOWED_MIME = Object.keys(SIGNATURES);

const farmerDir = (ctx, farmerId) => path.join(ctx.config.uploadsDir, String(farmerId));

/**
 * Stores an uploaded file under the data directory. The stored name is generated, the original name is kept only
 * as a sanitised label, and the file's first bytes must match its claimed type. No antivirus scan is performed.
 */
export function storeDocument(ctx, farmerId, file, type) {
  if (!ctx.config.uploadsDir)
    throw new HttpError(503, 'uploads_disabled', 'Uploads are not configured');
  const rule = SIGNATURES[file.mimetype];
  if (!rule || !file.buffer.subarray(0, rule.magic.length).equals(rule.magic)) {
    throw badRequest('Only PDF, PNG or JPEG files are accepted');
  }
  const count = ctx.db
    .prepare('SELECT COUNT(*) FROM documents WHERE farmer_id = ?')
    .pluck()
    .get(farmerId);
  if (count >= MAX_DOCUMENTS) throw badRequest(`You can keep up to ${MAX_DOCUMENTS} documents`);
  const storedName = `${randomUUID()}${rule.ext}`;
  const dir = farmerDir(ctx, farmerId);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, storedName), file.buffer);
  const label =
    path
      .basename(file.originalname)
      .replace(/[^\w.\- ]/g, '_')
      .slice(0, 80) || 'document';
  const id = Number(
    ctx.db
      .prepare(
        `INSERT INTO documents (farmer_id, type, original_name, stored_name, mime, size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(farmerId, type, label, storedName, file.mimetype, file.size, ctx.now()).lastInsertRowid,
  );
  audit(ctx, farmerId, 'document.uploaded', 'document', id, { type });
  return { id, type, name: label, mime: file.mimetype, size: file.size };
}

export function listDocuments(ctx, user, farmerId) {
  if (user.role === 'mitra') assertAssigned(ctx, user.id, farmerId);
  if (user.role === 'farmer' && user.id !== farmerId) throw forbidden();
  return ctx.db
    .prepare(
      `SELECT id, type, original_name AS name, mime, size, created_at AS createdAt FROM documents
       WHERE farmer_id = ? ORDER BY id DESC`,
    )
    .all(farmerId);
}

function loadDocument(ctx, user, id) {
  const row = ctx.db.prepare('SELECT * FROM documents WHERE id = ?').get(id);
  if (!row) throw notFound();
  if (user.role === 'farmer' && row.farmer_id !== user.id) throw notFound();
  if (user.role === 'mitra') {
    const assigned = ctx.db
      .prepare(
        'SELECT 1 FROM assignments WHERE farmer_id = ? AND mitra_id = ? AND ended_at IS NULL',
      )
      .get(row.farmer_id, user.id);
    if (!assigned) throw notFound();
  }
  return row;
}

export function documentFile(ctx, user, id) {
  const row = loadDocument(ctx, user, id);
  const file = path.join(farmerDir(ctx, row.farmer_id), row.stored_name);
  if (!existsSync(file)) throw notFound();
  return { file, mime: row.mime, name: row.original_name };
}

export function deleteDocument(ctx, user, id) {
  const row = loadDocument(ctx, user, id);
  rmSync(path.join(farmerDir(ctx, row.farmer_id), row.stored_name), { force: true });
  ctx.db.prepare('DELETE FROM documents WHERE id = ?').run(id);
  audit(ctx, user.id, 'document.deleted', 'document', id);
}
