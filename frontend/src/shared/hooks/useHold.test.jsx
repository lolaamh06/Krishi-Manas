import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useHold } from './useHold.js';

describe('useHold', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
  });
  afterEach(() => vi.useRealTimers());

  it('completes once after the full duration', () => {
    const done = vi.fn();
    const { result } = renderHook(() => useHold(1500, done));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(1000));
    expect(done).not.toHaveBeenCalled();
    expect(result.current.progress).toBeGreaterThan(0.5);
    act(() => vi.advanceTimersByTime(700));
    expect(done).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(2000));
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('resets and does not complete when released early', () => {
    const done = vi.fn();
    const { result } = renderHook(() => useHold(1500, done));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(600));
    act(() => result.current.stop());
    act(() => vi.advanceTimersByTime(3000));
    expect(done).not.toHaveBeenCalled();
    expect(result.current.progress).toBe(0);
  });
});
