import { expect, test } from '@playwright/test';

/**
 * Records, from before the app starts, every distinct transform of the page container and every distinct
 * stroke-dasharray of the gauge arc, frame by frame. A slide or a draw-in shows up as more than one value.
 */
async function record(page) {
  await page.addInitScript(() => {
    const seen = { transforms: new Set(), dashes: new Set(), arcFound: false };
    window.__motion = seen;
    const frame = () => {
      const main = document.querySelector('#main > div');
      const arc = document.querySelector('figure path[stroke-width="14"]:not([stroke*="/"])');
      if (main) seen.transforms.add(getComputedStyle(main).transform);
      if (arc) {
        seen.arcFound = true;
        seen.dashes.add(getComputedStyle(arc).strokeDasharray);
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  await page.goto('/farmer');
  await page.waitForTimeout(2000);
  return page.evaluate(() => ({
    transforms: [...window.__motion.transforms],
    dashes: [...window.__motion.dashes],
    arcFound: window.__motion.arcFound,
  }));
}

test('normal motion: the page slides in and the gauge arc draws', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'no-preference' });
  const result = await record(await context.newPage());
  expect(result.transforms.some((value) => value !== 'none')).toBe(true);
  expect(result.arcFound).toBe(true);
  expect(result.dashes.length).toBeGreaterThan(1);
  await context.close();
});

test('reduced motion: no slide and no draw-in', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const result = await record(await context.newPage());
  expect(result.transforms.every((value) => value === 'none')).toBe(true);
  expect(result.arcFound).toBe(true);
  expect(result.dashes.length).toBe(1);
  await context.close();
});
