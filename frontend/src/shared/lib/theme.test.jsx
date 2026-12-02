import { describe, expect, it } from 'vitest';
import { portalFromPath, resolveTheme } from './theme.jsx';

describe('portalFromPath', () => {
  it('maps the first path segment to a portal', () => {
    expect(portalFromPath('/farmer/checkin')).toBe('farmer');
    expect(portalFromPath('/mitra')).toBe('mitra');
    expect(portalFromPath('/admin/analytics')).toBe('admin');
    expect(portalFromPath('/')).toBe('landing');
    expect(portalFromPath('/nowhere')).toBe('landing');
  });
});

describe('resolveTheme', () => {
  it('follows the system by default', () => {
    expect(resolveTheme({ stored: null, portal: 'farmer', systemDark: true })).toBe('dark');
    expect(resolveTheme({ stored: null, portal: 'farmer', systemDark: false })).toBe('light');
  });

  it('starts admin dark until the user chooses', () => {
    expect(resolveTheme({ stored: null, portal: 'admin', systemDark: false })).toBe('dark');
    expect(resolveTheme({ stored: 'light', portal: 'admin', systemDark: false })).toBe('light');
    expect(resolveTheme({ stored: 'system', portal: 'admin', systemDark: false })).toBe('light');
  });

  it('honours an explicit choice over the system', () => {
    expect(resolveTheme({ stored: 'dark', portal: 'landing', systemDark: false })).toBe('dark');
  });
});
