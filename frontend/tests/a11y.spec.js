import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { hideDevTools, prepare, settle } from './helpers.js';

const PAGES = [
  { name: 'design lab', path: '/design', width: 1280 },
  { name: 'farmer home', path: '/farmer', width: 414 },
  { name: 'farmer check-in', path: '/farmer/check-in', width: 414 },
  { name: 'mitra dashboard', path: '/mitra', width: 1280 },
  { name: 'mitra cases', path: '/mitra/cases', width: 1280 },
  { name: 'admin command centre', path: '/admin', width: 1536 },
  { name: 'admin analytics', path: '/admin/analytics', width: 1536 },
  { name: 'landing', path: '/', width: 1280 },
];

for (const { name, path, width } of PAGES) {
  for (const theme of ['light', 'dark']) {
    test(`axe: ${name} (${theme}) has no serious or critical issues`, async ({ page }) => {
      await prepare(page, { theme });
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await settle(page);
      await hideDevTools(page);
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
