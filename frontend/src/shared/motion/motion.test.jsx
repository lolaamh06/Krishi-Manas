import { act, cleanup, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CountUp,
  durationMs,
  easing,
  fadeUpVariants,
  spring,
  stagger,
  useReducedMotion,
} from './index.js';

function stubReducedMotion(matches) {
  const listeners = new Set();
  const list = {
    matches,
    addEventListener: (_, cb) => listeners.add(cb),
    removeEventListener: (_, cb) => listeners.delete(cb),
  };
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => list),
  );
  return {
    set(next) {
      list.matches = next;
      listeners.forEach((cb) => cb());
    },
  };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('motion tokens', () => {
  it('match the brief exactly', () => {
    expect(durationMs).toEqual({ instant: 90, fast: 140, base: 240, slow: 420, hero: 800 });
    expect(easing).toEqual({ out: [0.22, 1, 0.36, 1], inOut: [0.65, 0, 0.35, 1] });
    expect(spring).toMatchObject({ stiffness: 320, damping: 30 });
    expect(stagger).toEqual({ stepMs: 40, maxChildren: 8 });
  });
});

describe('useReducedMotion', () => {
  it('reads the media query and reacts to changes', () => {
    const media = stubReducedMotion(false);
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
    act(() => media.set(true));
    expect(result.current).toBe(true);
  });

  it('is false when matchMedia is unavailable', () => {
    vi.stubGlobal('matchMedia', undefined);
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
  });
});

describe('variants', () => {
  it('slides 8 px normally and never slides when reduced', () => {
    expect(fadeUpVariants(false).hidden).toEqual({ opacity: 0, y: 8 });
    expect(fadeUpVariants(true).hidden).toEqual({ opacity: 0 });
    expect(fadeUpVariants(true).visible(3).transition.duration).toBeCloseTo(0.09);
    expect(fadeUpVariants(true).visible(3)).not.toHaveProperty('y');
  });

  it('caps the stagger delay at the eighth child', () => {
    const { visible } = fadeUpVariants(false);
    expect(visible(20).transition.delay).toBeCloseTo(0.28);
  });
});

describe('CountUp', () => {
  it('shows the final number immediately with reduced motion', () => {
    stubReducedMotion(true);
    const { container } = render(<CountUp value={1234} />);
    expect(container.querySelector('[data-count]').textContent).toBe('1,234');
  });

  it('starts at zero and reaches the final number', async () => {
    stubReducedMotion(false);
    const { container } = render(<CountUp value={250} />);
    expect(container.querySelector('[data-count]').textContent).toBe('0');
    await waitFor(() => expect(container.querySelector('[data-count]').textContent).toBe('250'), {
      timeout: 2000,
    });
  });

  it('exposes only the final value to assistive technology', () => {
    stubReducedMotion(false);
    render(<CountUp value={42} />);
    expect(screen.getByText('42').className).toContain('sr-only');
  });
});
