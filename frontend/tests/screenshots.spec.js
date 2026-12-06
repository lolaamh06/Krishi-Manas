import { test } from '@playwright/test';
import { hideDevTools, prepare, settle, shotsDir } from './helpers.js';

const THEMES = ['light', 'dark'];
const LANGS = ['en', 'hi'];

const MATRIX = [
  { name: 'farmer', path: '/farmer', widths: [360, 414], height: 800 },
  { name: 'mitra', path: '/mitra', widths: [768, 1280], height: 900 },
  { name: 'admin', path: '/admin', widths: [1280, 1536], height: 900 },
];

// Reduced motion gives the final state of every chart. A full-page capture resizes the viewport, which would
// otherwise restart chart animations mid-frame. Draw-in has its own capture below.
test.use({ reducedMotion: 'reduce' });
test.describe.configure({ mode: 'serial' });

for (const { name, path, widths, height } of MATRIX) {
  for (const width of widths) {
    for (const theme of THEMES) {
      for (const lang of LANGS) {
        test(`${name} ${width} ${theme} ${lang}`, async ({ page }) => {
          await prepare(page, { theme, lang });
          await page.setViewportSize({ width, height });
          await page.goto(path);
          await settle(page);
          await hideDevTools(page);
          await page.screenshot({
            path: `${shotsDir}${name}-${width}-${theme}-${lang}.png`,
            fullPage: true,
          });
        });
      }
    }
  }
}

for (const theme of THEMES) {
  for (const lang of LANGS) {
    test(`design lab 1280 ${theme} ${lang}`, async ({ page }) => {
      await prepare(page, { theme, lang });
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto('/design');
      await settle(page);
      await hideDevTools(page);
      await page.screenshot({
        path: `${shotsDir}design-1280-${theme}-${lang}.png`,
        fullPage: true,
      });
    });
  }
}

test.describe('draw-in', () => {
  test.use({ reducedMotion: 'no-preference' });

  // A controlled clock makes "120 ms into the animation" exact instead of racing the screenshot.
  test('chart draw-in captured mid-animation', async ({ page }, testInfo) => {
    await prepare(page, { theme: 'light' });
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.clock.install();
    await page.goto('/design');
    await page.getByRole('heading', { name: 'Design lab' }).waitFor();
    await page.clock.runFor(4000);
    await hideDevTools(page);
    const grid = page.getByTestId('chart-grid');
    await grid.scrollIntoViewIfNeeded();
    await page.getByRole('button', { name: 'Replay chart draw-in' }).click();
    await page.clock.runFor(120);
    await grid.screenshot({
      // Only overwrites the committed Phase 1 image when asked: UPDATE_PHASE1_DRAWIN=1.
      path: process.env.UPDATE_PHASE1_DRAWIN
        ? `${shotsDir}chart-draw-in-mid-animation.png`
        : testInfo.outputPath('chart-draw-in-mid-animation.png'),
      animations: 'allow',
    });
  });
});
