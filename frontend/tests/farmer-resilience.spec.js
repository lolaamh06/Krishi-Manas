import { expect, test } from '@playwright/test';
import { signIn } from './helpers.js';

const noWebGL = (page) =>
  page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function getContext(type, ...rest) {
      return /webgl/i.test(type) ? null : original.call(this, type, ...rest);
    };
  });

async function plotsRendered(page) {
  await expect(page.getByText('Your score', { exact: true })).toBeVisible();
  await expect(
    page.getByText('Each plot is coloured by that check-in', { exact: false }),
  ).toBeVisible();
  await expect(page.getByText('Next check-in', { exact: true })).toBeVisible();
}

test('farmer home keeps its plots and the whole page without WebGL', async ({ page }) => {
  await noWebGL(page);
  await signIn(page, 'farmer');
  await page.goto('/farmer');
  await plotsRendered(page);
});

test('farmer home keeps working when the 3D chunk fails to load', async ({ page }) => {
  await page.route('**/PlotsScene*', (route) => route.abort());
  await page.route('**/src/shared/three/PlotsScene*', (route) => route.abort());
  await signIn(page, 'farmer');
  await page.goto('/farmer');
  await plotsRendered(page);
});

test('farmer home with reduced motion shows the plots without 3D motion', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await signIn(page, 'farmer');
  await page.goto('/farmer');
  await plotsRendered(page);
  await context.close();
});

test('signed-in portals keep the console clean and store only theme and language', async ({
  page,
}) => {
  const messages = [];
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !/THREE\.Clock/.test(m.text())) {
      messages.push(m.text());
    }
  });
  await signIn(page, 'farmer');
  await page.goto('/farmer/history');
  await expect(page.getByRole('heading', { name: 'History' })).toBeVisible();
  const stored = await page.evaluate(() => ({
    local: Object.keys(localStorage),
    session: Object.keys(sessionStorage),
    url: location.href,
  }));
  for (const key of [...stored.local, ...stored.session]) {
    expect(key).toMatch(/theme|lang|i18n/i);
  }
  expect(stored.url).not.toMatch(/answer|score|wellbeing|safety|pin/i);
  expect(messages).toEqual([]);
});
