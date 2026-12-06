import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { prepare, settle, signIn } from './helpers.js';

const PAGES = [
  { name: 'design lab', path: '/design', width: 1280 },
  { name: 'farmer login', path: '/farmer/login', width: 414 },
  { name: 'farmer register', path: '/farmer/register', width: 414 },
  { name: 'mitra login', path: '/mitra/login', width: 1280 },
  { name: 'farmer home', path: '/farmer', width: 414, role: 'farmer' },
  { name: 'farmer history', path: '/farmer/history', width: 414, role: 'farmer' },
  { name: 'farmer schemes', path: '/farmer/schemes', width: 414, role: 'farmer' },
  { name: 'farmer documents', path: '/farmer/documents', width: 414, role: 'farmer' },
  { name: 'farmer notifications', path: '/farmer/notifications', width: 414, role: 'farmer' },
  { name: 'farmer profile', path: '/farmer/profile', width: 414, role: 'farmer' },
  { name: 'mitra dashboard', path: '/mitra', width: 1280, role: 'mitra' },
  { name: 'mitra cases', path: '/mitra/cases', width: 1280, role: 'mitra' },
  { name: 'mitra farmers', path: '/mitra/farmers', width: 1280, role: 'mitra' },
  { name: 'mitra tasks', path: '/mitra/tasks', width: 1280, role: 'mitra' },
  { name: 'mitra analytics', path: '/mitra/analytics', width: 1280, role: 'mitra' },
  { name: 'admin command centre', path: '/admin', width: 1536 },
  { name: 'admin analytics', path: '/admin/analytics', width: 1536 },
  { name: 'landing', path: '/', width: 1280 },
];

for (const { name, path, width, role } of PAGES) {
  for (const theme of ['light', 'dark']) {
    test(`axe: ${name} (${theme}) has no serious or critical issues`, async ({ page }) => {
      await prepare(page, { theme });
      if (role) await signIn(page, role);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await settle(page);
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(
        blocking.map(
          (v) =>
            `${v.id} (${v.impact}): ${v.nodes
              .slice(0, 3)
              .map((n) => n.target.join(' '))
              .join(' | ')}`,
        ),
      ).toEqual([]);
    });
  }
}
