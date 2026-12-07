import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { phase5Dir, prepare, settle, signIn } from './helpers.js';

const PAGES = [
  ['command', '/admin'],
  ['farmers', '/admin/farmers'],
  ['mitras', '/admin/mitras'],
  ['cases', '/admin/cases'],
  ['reassignments', '/admin/reassignments'],
  ['analytics', '/admin/analytics'],
  ['schemes', '/admin/schemes'],
  ['broadcasts', '/admin/broadcasts'],
  ['reports', '/admin/reports'],
  ['settings', '/admin/settings'],
  ['notifications', '/admin/notifications'],
  ['profile', '/admin/profile'],
];
const MAIN = new Set(['command', 'farmers', 'cases', 'analytics', 'settings']);

test.use({ reducedMotion: 'reduce' });

for (const [name, path] of PAGES) {
  for (const theme of ['light', 'dark']) {
    for (const lang of MAIN.has(name) ? ['en', 'hi'] : ['en']) {
      test(`admin ${name} ${theme} ${lang}`, async ({ page }) => {
        const problems = [];
        page.on('pageerror', (e) => problems.push(e.message));
        page.on('console', (m) => {
          if (m.type() === 'error') problems.push(m.text());
        });
        await prepare(page, { theme, lang });
        await signIn(page, 'admin');
        const widths = name === 'command' ? [768, 1280, 1536] : [1280, 1536];
        for (const width of widths) {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(path);
          await expect(page.locator('h1').first()).toBeVisible();
          await settle(page);
          await page.screenshot({
            path: `${phase5Dir}admin-${name}-${width}-${theme}-${lang}.png`,
            fullPage: true,
          });
        }
        const result = await new AxeBuilder({ page }).analyze();
        const bad = result.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
        expect(bad.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
        expect(problems).toEqual([]);
      });
    }
  }
}
