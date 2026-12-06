import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '../i18n/index.js';
import App from './App.jsx';

// The first render compiles the lazy portal chunks, which can take a few seconds on a cold run.
const SLOW = { timeout: 40_000 };

describe('App', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    window.history.pushState({}, '', '/');
  });

  it('renders the landing page with its ten sections', async () => {
    render(<App />);
    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: /Notice farmer distress earlier/ },
        SLOW,
      ),
    ).toBeTruthy();
    for (const id of ['problem', 'how', 'explain-score', 'score', 'portals', 'pilot', 'limits']) {
      expect(document.getElementById(id)).not.toBeNull();
    }
    expect(screen.getByRole('contentinfo')).toBeTruthy();
  });

  it('shows the 404 page for an unknown path', async () => {
    window.history.pushState({}, '', '/nowhere');
    render(<App />);
    expect(await screen.findByText('Page not found', {}, SLOW)).toBeTruthy();
  });

  it('applies the portal and theme attributes to the root element', async () => {
    window.history.pushState({}, '', '/admin');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(<App />);
    // The sidebar and the small-screen bar both carry this label; CSS shows one of them.
    expect(
      (await screen.findAllByRole('navigation', { name: 'Admin navigation' }, SLOW)).length,
    ).toBe(2);
    expect(document.documentElement.dataset.portal).toBe('admin');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
