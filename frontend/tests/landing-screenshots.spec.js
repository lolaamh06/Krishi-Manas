import { test } from '@playwright/test';
import {
  calculate,
  hideDevTools,
  phase2Dir,
  prepare,
  scrollThrough,
  settle,
  ZONE_CASES,
} from './helpers.js';

const WIDTHS = [360, 768, 1280, 1536];

test.describe('landing full page, final states', () => {
  test.use({ reducedMotion: 'reduce' });
  test.describe.configure({ mode: 'serial' });

  for (const width of WIDTHS) {
    for (const theme of ['light', 'dark']) {
      for (const lang of ['en', 'hi']) {
        test(`landing ${width} ${theme} ${lang}`, async ({ page }) => {
          await prepare(page, { theme, lang });
          await page.setViewportSize({ width, height: 900 });
          await page.goto('/');
          await settle(page);
          await hideDevTools(page);
          await scrollThrough(page);
          await page.screenshot({
            path: `${phase2Dir}landing-${width}-${theme}-${lang}.png`,
            fullPage: true,
          });
        });
      }
    }
  }
});

test.describe('calculator results', () => {
  test.use({ reducedMotion: 'reduce' });
  for (const [zone, answers] of Object.entries(ZONE_CASES)) {
    test(`calculator result ${zone}`, async ({ page }) => {
      await prepare(page, { theme: 'light' });
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto('/');
      await hideDevTools(page);
      await page.locator('#score').scrollIntoViewIfNeeded();
      await calculate(page, answers);
      await page.getByText('partial estimate (wellbeing not included)').waitFor();
      await page.waitForTimeout(800);
      await page.locator('#score').screenshot({ path: `${phase2Dir}calculator-${zone}.png` });
    });
  }
});

test.describe('motion captures', () => {
  test('hero with 3D plots', async ({ page }) => {
    await prepare(page, { theme: 'light' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await hideDevTools(page);
    await page.locator('canvas').first().waitFor({ timeout: 15_000 });
    await page.waitForTimeout(2500);
    await page.mouse.move(900, 300);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${phase2Dir}hero-3d.png` });
  });

  test('pinned explainer mid-scroll', async ({ page }) => {
    await prepare(page, { theme: 'light' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await settle(page);
    await hideDevTools(page);
    const top = await page
      .locator('#how')
      .evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    await page.evaluate((y) => window.scrollTo(0, y - 72), top);
    await page.waitForTimeout(1500);
    await page.mouse.wheel(0, 700);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${phase2Dir}explainer-pinned-mid.png` });
  });
});
