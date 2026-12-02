import { expect, test } from '@playwright/test';

const DARK_BG = 'rgb(10, 20, 17)';
const LIGHT_BG = 'rgb(233, 239, 232)';

async function firstPaintState(browser, { colorScheme, path }) {
  const context = await browser.newContext({ colorScheme });
  const page = await context.newPage();
  // Block the app bundle: what remains is exactly what the browser paints before React starts.
  await page.route('**/assets/index-*.js', (route) => route.abort());
  await page.goto(path);
  const state = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    portal: document.documentElement.dataset.portal,
    background: getComputedStyle(document.body).backgroundColor,
  }));
  await context.close();
  return state;
}

test('production: dark system preference paints dark before the app script runs', async ({
  browser,
}) => {
  const state = await firstPaintState(browser, { colorScheme: 'dark', path: '/farmer' });
  expect(state).toEqual({ theme: 'dark', portal: 'farmer', background: DARK_BG });
});

test('production: light system preference paints light', async ({ browser }) => {
  const state = await firstPaintState(browser, { colorScheme: 'light', path: '/farmer' });
  expect(state).toEqual({ theme: 'light', portal: 'farmer', background: LIGHT_BG });
});

test('production: admin paints dark by default even on a light system', async ({ browser }) => {
  const state = await firstPaintState(browser, { colorScheme: 'light', path: '/admin' });
  expect(state).toEqual({ theme: 'dark', portal: 'admin', background: DARK_BG });
});

test('production build has no design lab or dev switcher', async ({ page }) => {
  await page.goto('/design');
  await expect(page.getByText('Page not found')).toBeVisible();
  await page.goto('/farmer');
  await expect(page.getByRole('navigation', { name: 'Dev only' })).toHaveCount(0);
});
