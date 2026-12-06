import { notFound } from '../../lib/http.js';
import { latestScore } from '../checkins/service.js';

/** Rule matching against a farmer's latest score inputs. Sample rules only: verify before real use. */
export function matchesScheme(rules, score) {
  if (!score) return false;
  if (rules.maxLandAcres !== undefined && score.land_acres > rules.maxLandAcres) return false;
  if (rules.loanStates && !rules.loanStates.includes(score.loan)) return false;
  if (rules.harvests && !rules.harvests.includes(score.harvest)) return false;
  if (rules.zones && !rules.zones.includes(score.zone)) return false;
  return true;
}

const view = (row, lang) => ({
  id: row.id,
  slug: row.slug,
  name: lang === 'hi' ? row.name_hi : row.name_en,
  summary: lang === 'hi' ? row.summary_hi : row.summary_en,
  rules: JSON.parse(row.rules_json),
  sample: Boolean(row.sample),
});

export function listSchemes(ctx, lang = 'en') {
  return ctx.db
    .prepare('SELECT * FROM schemes ORDER BY id')
    .all()
    .map((row) => view(row, lang));
}

export function listSchemesForFarmer(ctx, farmerId, lang) {
  const score = latestScore(ctx.db, farmerId);
  const states = new Map(
    ctx.db
      .prepare('SELECT scheme_id, state FROM farmer_schemes WHERE farmer_id = ?')
      .all(farmerId)
      .map((r) => [r.scheme_id, r.state]),
  );
  return ctx.db
    .prepare('SELECT * FROM schemes ORDER BY id')
    .all()
    .map((row) => ({
      ...view(row, lang),
      matched: matchesScheme(JSON.parse(row.rules_json), score),
      state: states.get(row.id) ?? null,
    }));
}

export function setSchemeState(ctx, farmerId, slug, state) {
  const scheme = ctx.db.prepare('SELECT id FROM schemes WHERE slug = ?').get(slug);
  if (!scheme) throw notFound();
  if (state === 'none') {
    ctx.db
      .prepare('DELETE FROM farmer_schemes WHERE farmer_id = ? AND scheme_id = ?')
      .run(farmerId, scheme.id);
    return;
  }
  ctx.db
    .prepare(
      `INSERT INTO farmer_schemes (farmer_id, scheme_id, state, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT (farmer_id, scheme_id) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at`,
    )
    .run(farmerId, scheme.id, state, ctx.now());
}
