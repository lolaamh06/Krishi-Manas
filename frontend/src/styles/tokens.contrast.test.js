import { describe, expect, it } from 'vitest';
import { contrast, evaluate } from '../../../scripts/check-contrast.mjs';

describe('colour tokens', () => {
  it('computes known contrast ratios', () => {
    expect(contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 1);
    expect(contrast([255, 255, 255], [255, 255, 255])).toBeCloseTo(1, 5);
  });

  it('covers both themes and every portal accent', () => {
    const rows = evaluate();
    expect(new Set(rows.map((r) => r.theme))).toEqual(new Set(['light', 'dark']));
    expect(new Set(rows.filter((r) => r.portal !== '-').map((r) => r.portal))).toEqual(
      new Set(['landing', 'farmer', 'mitra', 'admin']),
    );
  });

  it('passes every text, non-text and on-accent pair', () => {
    const failures = evaluate().filter((r) => !r.pass);
    expect(failures).toEqual([]);
  });
});
