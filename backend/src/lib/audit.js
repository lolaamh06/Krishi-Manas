/**
 * Writes an audit entry. `meta` must never hold wellbeing or safety answers; pass identifiers and field names only.
 */
export function audit(ctx, actorId, action, entity, entityId = null, meta = null) {
  ctx.db
    .prepare(
      'INSERT INTO audit_log (actor_id, action, entity, entity_id, meta_json, at) VALUES (?, ?, ?, ?, ?, ?)',
    )
    .run(actorId ?? null, action, entity, entityId, meta ? JSON.stringify(meta) : null, ctx.now());
}
