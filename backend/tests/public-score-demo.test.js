import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

const valid = {
  loanOverdue: 'd31_90',
  harvest: 'partial',
  landAcres: 1.5,
  market: 'low',
  weather: 'flood',
};
const post = (app, body) => request(app).post('/api/public/score-demo').send(body);

describe('POST /api/public/score-demo', () => {
  it('scores a valid request without wellbeing and labels it partial', async () => {
    const response = await post(createApp(), valid);
    expect(response.status).toBe(200);
    expect(response.body.partial).toBe(true);
    expect(response.body.note).toBe('partial estimate (wellbeing not included)');
    expect(['safe', 'watch', 'urgent']).toContain(response.body.zone);
    expect(response.body.final).toBeGreaterThanOrEqual(0);
    expect(response.body.reasons.length).toBeLessThanOrEqual(3);
  });

  it('returns a stable response shape', async () => {
    const { body } = await post(createApp(), valid);
    expect(Object.keys(body).sort()).toEqual([
      'final',
      'note',
      'partial',
      'pillars',
      'reasons',
      'zone',
    ]);
    expect(Object.keys(body.pillars).sort()).toEqual(['F', 'M', 'P']);
    for (const reason of body.reasons) {
      expect(Object.keys(reason).sort()).toEqual(['code', 'contribution']);
    }
  });

  it('matches the engine result for known input', async () => {
    const { body } = await post(createApp(), valid);
    expect(body.final).toBe(
      Math.round((0.65 * 30 + 0.6 * 25 + 15 * (0.6 * 0.5 + 0.4 * 0.8)) * 1.15),
    );
  });

  it('lifts severe debt with a failed harvest to Urgent', async () => {
    const { body } = await post(createApp(), {
      ...valid,
      loanOverdue: 'd90_plus',
      harvest: 'failed',
      market: 'active',
      weather: 'none',
    });
    expect(body.final).toBeGreaterThanOrEqual(65);
    expect(body.zone).toBe('urgent');
  });

  it('never mentions wellbeing or safety outside the fixed note', async () => {
    const app = createApp();
    for (const harvest of ['good', 'partial', 'failed']) {
      const { text, body } = await post(app, { ...valid, harvest });
      const outside = text.replace(body.note, '');
      expect(outside).not.toMatch(/wellbeing|safety|suicide|self-harm/i);
    }
  });

  it('sets no cookies and forbids caching', async () => {
    const response = await post(createApp(), valid);
    expect(response.headers['set-cookie']).toBeUndefined();
    expect(response.headers['cache-control']).toBe('no-store');
  });

  describe('validation', () => {
    const failures = [
      ['missing loanOverdue', { ...valid, loanOverdue: undefined }],
      ['bad loanOverdue', { ...valid, loanOverdue: 'lots' }],
      ['bad harvest', { ...valid, harvest: 'great' }],
      ['bad market', { ...valid, market: 'booming' }],
      ['bad weather', { ...valid, weather: 'snow' }],
      ['negative land', { ...valid, landAcres: -1 }],
      ['land as text', { ...valid, landAcres: '2' }],
      ['huge land', { ...valid, landAcres: 5000 }],
    ];
    it.each(failures)('rejects %s', async (_name, body) => {
      const response = await post(createApp(), body);
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('validation_error');
      expect(Object.keys(response.body)).toEqual(['error']);
    });

    it('rejects an empty body and a missing body', async () => {
      expect((await post(createApp(), {})).status).toBe(400);
      expect((await request(createApp()).post('/api/public/score-demo')).status).toBe(400);
    });

    it.each(['wellbeing', 'safety', 'previousFinal', 'loanAmount', 'extra'])(
      'rejects unknown field %s',
      async (field) => {
        const response = await post(createApp(), { ...valid, [field]: 'yes' });
        expect(response.status).toBe(400);
        expect(response.body.error.message).toContain(field);
      },
    );

    it('does not echo submitted values in the error', async () => {
      const response = await post(createApp(), { ...valid, harvest: 'SECRET-VALUE' });
      expect(JSON.stringify(response.body)).not.toContain('SECRET-VALUE');
    });
  });

  describe('rate limit', () => {
    it('allows 20 requests a minute per IP and then answers 429 as JSON', async () => {
      const app = createApp();
      for (let i = 0; i < 20; i += 1) {
        expect((await post(app, valid)).status).toBe(200);
      }
      const limited = await post(app, valid);
      expect(limited.status).toBe(429);
      expect(limited.headers['content-type']).toMatch(/json/);
      expect(limited.body.error.code).toBe('rate_limited');
    });

    it('counts invalid requests too', async () => {
      const app = createApp();
      for (let i = 0; i < 20; i += 1) await post(app, {});
      expect((await post(app, valid)).status).toBe(429);
    });
  });
});
