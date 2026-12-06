import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import defaultConfig from '../config/dpi.config.json' with { type: 'json' };
import {
  HARVEST_OUTCOMES,
  LOAN_STATES,
  MARKET_STATES,
  WEATHER_ADVISORIES,
  computeDpi,
  loanStateFromDays,
  zoneFor,
} from './index.js';

const base = {
  loanOverdue: 'none',
  harvest: 'good',
  landAcres: 5,
  market: 'active',
  weather: 'none',
};
const run = (overrides = {}) => computeDpi({ ...base, ...overrides });
const yes = (n) => Array.from({ length: 4 }, (_, i) => (i < n ? 'yes' : 'no'));

describe('pillars', () => {
  it.each([
    ['none', 0],
    ['d1_30', 0.3],
    ['d31_90', 0.65],
    ['d90_plus', 1],
  ])('F for loan %s is %s', (loanOverdue, F) => {
    expect(run({ loanOverdue }).pillars.F).toBe(F);
  });

  it.each([
    ['good', 0],
    ['partial', 0.5],
    ['failed', 1],
  ])('P for harvest %s on 5 acres is %s', (harvest, P) => {
    expect(run({ harvest }).pillars.P).toBe(P);
  });

  it('boosts P by 1.2 under 2 acres and caps it at 1', () => {
    expect(run({ harvest: 'partial', landAcres: 1.9 }).pillars.P).toBeCloseTo(0.6);
    expect(run({ harvest: 'partial', landAcres: 2 }).pillars.P).toBe(0.5);
    expect(run({ harvest: 'failed', landAcres: 1 }).pillars.P).toBe(1);
    expect(run({ harvest: 'good', landAcres: 0.5 }).pillars.P).toBe(0);
  });

  it.each([
    ['active', 'none', 0],
    ['low', 'none', 0.3],
    ['inactive', 'none', 0.6],
    ['active', 'flood', 0.32],
    ['active', 'drought', 0.32],
    ['inactive', 'flood', 0.92],
  ])('M for market %s and weather %s is %s', (market, weather, M) => {
    expect(run({ market, weather }).pillars.M).toBeCloseTo(M);
  });

  it('W is the share of the four wellbeing answers that are yes', () => {
    expect(run({ wellbeing: yes(0) }).pillars.W).toBe(0);
    expect(run({ wellbeing: yes(1) }).pillars.W).toBe(0.25);
    expect(run({ wellbeing: yes(3) }).pillars.W).toBe(0.75);
    expect(run({ wellbeing: yes(4) }).pillars.W).toBe(1);
  });

  it('counts skipped wellbeing answers as not yes and marks the score partial', () => {
    const result = run({ wellbeing: ['yes', 'skipped', 'no', 'skipped'] });
    expect(result.pillars.W).toBe(0.25);
    expect(result.partial).toBe(true);
    expect(run({ wellbeing: yes(2) }).partial).toBe(false);
    expect(run().partial).toBe(true);
  });
});

describe('combining', () => {
  it('weights the pillars 30, 25, 15, 30', () => {
    expect(run({ loanOverdue: 'd1_30' }).raw).toBe(9);
    expect(run({ harvest: 'partial' }).raw).toBe(13);
    expect(run({ market: 'inactive' }).raw).toBe(9);
    expect(run({ wellbeing: yes(4) }).raw).toBe(30);
  });

  it('multiplies by 1.15 only when F >= 0.65 and P >= 0.5', () => {
    expect(run({ loanOverdue: 'd31_90', harvest: 'partial' }).raw).toBe(
      Math.round((19.5 + 12.5) * 1.15),
    );
    expect(run({ loanOverdue: 'd1_30', harvest: 'failed' }).raw).toBe(34);
    expect(run({ loanOverdue: 'd31_90', harvest: 'good' }).raw).toBe(20);
  });

  it('caps at 100', () => {
    const result = run({
      loanOverdue: 'd90_plus',
      harvest: 'failed',
      market: 'inactive',
      weather: 'drought',
      wellbeing: yes(4),
    });
    expect(result.raw).toBe(100);
    expect(result.final).toBe(100);
  });

  it('ignores loanAmount', () => {
    expect(run({ loanAmount: 9_000_000 })).toEqual(run({ loanAmount: 1 }));
  });
});

describe('every F x P combination (5 acres, no other stress)', () => {
  const expected = {
    'none/good': 0,
    'none/partial': 13,
    'none/failed': 25,
    'd1_30/good': 9,
    'd1_30/partial': 22,
    'd1_30/failed': 34,
    'd31_90/good': 20,
    'd31_90/partial': 37,
    'd31_90/failed': 51,
    'd90_plus/good': 30,
    'd90_plus/partial': 49,
    'd90_plus/failed': 65,
  };
  for (const loanOverdue of LOAN_STATES) {
    for (const harvest of HARVEST_OUTCOMES) {
      it(`${loanOverdue} with ${harvest} harvest`, () => {
        expect(run({ loanOverdue, harvest }).final).toBe(expected[`${loanOverdue}/${harvest}`]);
      });
    }
  }
});

describe('smoothing', () => {
  it('uses raw for a first score and for rises', () => {
    expect(run({ harvest: 'partial' }).final).toBe(13);
    expect(run({ harvest: 'partial', previousFinal: 5 }).final).toBe(13);
    expect(run({ harvest: 'partial', previousFinal: 13 }).final).toBe(13);
  });

  it('blends 0.7 raw with 0.3 previous on a fall', () => {
    expect(run({ previousFinal: 50 }).raw).toBe(0);
    expect(run({ previousFinal: 50 }).final).toBe(15);
    expect(run({ harvest: 'partial', previousFinal: 60 }).final).toBe(Math.round(0.7 * 13 + 18));
  });
});

describe('floors', () => {
  it('lifts F = 1 with P = 1 to at least 65 even without wellbeing answers', () => {
    const result = run({ loanOverdue: 'd90_plus', harvest: 'failed' });
    expect(result.raw).toBe(63);
    expect(result.final).toBe(65);
    expect(result.zone).toBe('urgent');
    expect(result.reasons.map((r) => r.code)).toContain('severe_debt_failed_harvest');
  });

  it('applies the compound floor against smoothing', () => {
    const result = run({ loanOverdue: 'd90_plus', harvest: 'failed', previousFinal: 70 });
    expect(result.final).toBeGreaterThanOrEqual(65);
  });

  it('does not apply when only one pillar is maxed', () => {
    expect(run({ loanOverdue: 'd90_plus', harvest: 'partial' }).final).toBeLessThan(65);
  });

  it('safety yes forces at least 65 and sets forced_by_safety', () => {
    const result = run({ safety: 'yes' });
    expect(result.final).toBe(65);
    expect(result.zone).toBe('urgent');
    expect(result.forced_by_safety).toBe(true);
    expect(result.reasons[0]).toMatchObject({ code: 'safety_override', internal: true });
  });

  it('safety yes keeps a higher score and still sets the flag', () => {
    const result = run({
      safety: 'yes',
      loanOverdue: 'd90_plus',
      harvest: 'failed',
      market: 'inactive',
      weather: 'flood',
    });
    expect(result.final).toBeGreaterThan(65);
    expect(result.forced_by_safety).toBe(true);
  });

  it.each(['no', 'skipped'])('safety %s does not force anything', (safety) => {
    const result = run({ safety });
    expect(result.final).toBe(0);
    expect(result.forced_by_safety).toBe(false);
  });
});

describe('zones', () => {
  it.each([
    [0, 'safe'],
    [34, 'safe'],
    [35, 'watch'],
    [64, 'watch'],
    [65, 'urgent'],
    [100, 'urgent'],
  ])('score %s is %s', (score, zone) => {
    expect(zoneFor(score)).toBe(zone);
  });

  it('takes zone limits from config', () => {
    expect(zoneFor(40, { safeBelow: 45, urgentFrom: 70 })).toBe('safe');
    const config = { ...defaultConfig, zones: { safeBelow: 10, urgentFrom: 20 } };
    expect(computeDpi({ ...base, harvest: 'partial' }, config).zone).toBe('watch');
    expect(computeDpi({ ...base, loanOverdue: 'd31_90' }, config).zone).toBe('urgent');
  });
});

describe('trend', () => {
  it('is null without a previous score', () => {
    expect(run().trend).toBeNull();
  });

  it.each([
    [13, 8, 'worsening'],
    [13, 9, 'steady'],
    [13, 13, 'steady'],
    [13, 19, 'steady'],
    [13, 20, 'improving'],
  ])('raw 13 versus previous (%s) %s is %s (falls are smoothed)', (_raw, previousFinal, trend) => {
    expect(run({ harvest: 'partial', previousFinal }).trend).toBe(trend);
  });
});

describe('reasons', () => {
  it('lists at most three, largest contribution first, as stable codes with numbers', () => {
    const result = run({
      loanOverdue: 'd90_plus',
      harvest: 'failed',
      market: 'inactive',
      weather: 'drought',
      wellbeing: yes(2),
    });
    expect(result.reasons).toHaveLength(3);
    const values = result.reasons.map((r) => r.contribution);
    expect([...values].sort((a, b) => b - a)).toEqual(values);
    expect(result.reasons[0].code).toBe('loan_overdue_severe');
    for (const reason of result.reasons) {
      expect(reason.code).toMatch(/^[a-z0-9_]+$/);
      expect(typeof reason.contribution).toBe('number');
    }
  });

  it('marks wellbeing and safety reasons internal and the rest not', () => {
    const result = run({ loanOverdue: 'd1_30', wellbeing: yes(4) });
    const byCode = Object.fromEntries(result.reasons.map((r) => [r.code, r.internal]));
    expect(byCode.wellbeing_concerns).toBe(true);
    expect(byCode.loan_overdue_minor).toBe(false);
  });

  it('is empty when nothing contributes', () => {
    expect(run().reasons).toEqual([]);
  });
});

describe('validation and determinism', () => {
  it.each([
    [{ loanOverdue: 'x' }],
    [{ harvest: 'x' }],
    [{ market: 'x' }],
    [{ weather: 'x' }],
    [{ landAcres: -1 }],
    [{ landAcres: Number.NaN }],
    [{ previousFinal: 101 }],
    [{ safety: 'maybe' }],
    [{ wellbeing: ['yes', 'maybe'] }],
  ])('rejects %j', (overrides) => {
    expect(() => run(overrides)).toThrow(RangeError);
  });

  it('gives the same output for the same input', () => {
    const input = {
      ...base,
      loanOverdue: 'd31_90',
      harvest: 'partial',
      wellbeing: yes(1),
      previousFinal: 40,
    };
    expect(computeDpi(input)).toEqual(computeDpi(structuredClone(input)));
  });

  it('does not mutate its input', () => {
    const input = { ...base, wellbeing: yes(1) };
    const copy = structuredClone(input);
    computeDpi(input);
    expect(input).toEqual(copy);
  });

  it('maps days overdue to a loan state', () => {
    expect([0, -3, 1, 30, 31, 90, 91].map(loanStateFromDays)).toEqual([
      'none',
      'none',
      'd1_30',
      'd1_30',
      'd31_90',
      'd31_90',
      'd90_plus',
    ]);
  });

  it('keeps final within 0 to 100 and in a valid zone for random valid input', () => {
    let seed = 12345;
    const next = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const choose = (list) => list[Math.floor(next() * list.length)];
    const answers = ['yes', 'no', 'skipped'];
    for (let i = 0; i < 2000; i += 1) {
      const result = computeDpi({
        loanOverdue: choose(LOAN_STATES),
        harvest: choose(HARVEST_OUTCOMES),
        landAcres: next() * 10,
        market: choose(MARKET_STATES),
        weather: choose(WEATHER_ADVISORIES),
        wellbeing: Array.from({ length: 4 }, () => choose(answers)),
        safety: choose(answers),
        previousFinal: next() < 0.3 ? null : Math.floor(next() * 101),
      });
      expect(result.final).toBeGreaterThanOrEqual(0);
      expect(result.final).toBeLessThanOrEqual(100);
      expect(['safe', 'watch', 'urgent']).toContain(result.zone);
      expect(result.reasons.length).toBeLessThanOrEqual(3);
    }
  });
});

describe('documented maximum without wellbeing', () => {
  const noWellbeing = (extra) => {
    let max = 0;
    for (const loanOverdue of LOAN_STATES) {
      for (const harvest of HARVEST_OUTCOMES) {
        for (const market of MARKET_STATES) {
          for (const weather of WEATHER_ADVISORIES) {
            for (const landAcres of [1, 5]) {
              const result = computeDpi(
                { loanOverdue, harvest, landAcres, market, weather },
                extra,
              );
              max = Math.max(max, result.final);
            }
          }
        }
      }
    }
    return max;
  };

  it('is 79 with the compound multiplier and 69 without it', () => {
    expect(noWellbeing()).toBe(79);
    const noBoost = { ...defaultConfig, compound: { ...defaultConfig.compound, multiplier: 1 } };
    expect(noWellbeing(noBoost)).toBe(69);
  });

  it('matches the figures written in docs/dpi-model.md', () => {
    const doc = readFileSync(new URL('../../../docs/dpi-model.md', import.meta.url), 'utf8');
    expect(doc).toMatch(/69 \(about 70\)/);
    expect(doc).toMatch(/79 with the compound/);
  });
});
