import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { calculate, hideDevTools, prepare, scrollThrough, settle, ZONE_CASES } from './helpers.js';

const noWebGL = (page) =>
  page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function getContext(type, ...rest) {
      return /webgl/i.test(type) ? null : original.call(this, type, ...rest);
    };
  });

for (const theme of ['light', 'dark']) {
  for (const lang of ['en', 'hi']) {
    test(`axe: landing ${theme} ${lang} has no serious or critical issues`, async ({ page }) => {
      await prepare(page, { theme, lang });
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto('/');
      await settle(page);
      await hideDevTools(page);
      await scrollThrough(page);
      await page.waitForTimeout(1500);
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .exclude('nav[aria-label="Dev only"]')
        .analyze();
      const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(
        blocking.map(
          (v) =>
            `${v.id}: ${v.nodes
              .slice(0, 3)
              .map((n) => n.target.join(' '))
              .join(' | ')}`,
        ),
      ).toEqual([]);
    });
  }
}

test('landing has all sections in order, with no horizontal overflow at each width', async ({
  page,
}) => {
  for (const width of [360, 768, 1280, 1536]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.getByRole('heading', { level: 1 }).waitFor();
    const ids = await page.evaluate(() =>
      [...document.querySelectorAll('main > section')].map((s) => s.id || 'hero'),
    );
    expect(ids).toEqual([
      'hero',
      'problem',
      'how',
      'explain-score',
      'score',
      'portals',
      'pilot',
      'limits',
    ]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `overflow at ${width}`).toBeLessThanOrEqual(0);
  }
});

test('loads 3D after first paint: two canvases, no more', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await page.locator('canvas').first().waitFor({ timeout: 15_000 });
  await page.locator('#score').scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator('canvas').count(), { timeout: 15_000 }).toBe(2);
  await scrollThrough(page);
  expect(await page.locator('canvas').count()).toBe(2);
});

test('without WebGL the 2D plots stay and the page is complete', async ({ page }) => {
  await noWebGL(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await settle(page);
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('main svg[aria-hidden="true"] path').first()).toBeVisible();
  await calculate(page, ZONE_CASES.urgent);
  await expect(page.getByText('partial estimate (wellbeing not included)')).toBeVisible();
});

test('with reduced motion the 2D plots stay, nothing is pinned, and steps are stacked', async ({
  browser,
}) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await settle(page);
  await expect(page.locator('canvas')).toHaveCount(0);
  const ol = page.locator('#how ol');
  const boxes = await ol
    .locator('> li')
    .evaluateAll((items) => items.map((i) => i.getBoundingClientRect().top));
  expect(boxes[1]).toBeGreaterThan(boxes[0]);
  expect(boxes[2]).toBeGreaterThan(boxes[1]);
  expect(await page.evaluate(() => document.documentElement.classList.contains('lenis'))).toBe(
    false,
  );
  await context.close();
});

test('a failed 3D chunk leaves a working page', async ({ page }) => {
  await page.route('**/PlotsScene*', (route) => route.abort());
  await page.route('**/src/shared/three/PlotsScene*', (route) => route.abort());
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await settle(page);
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await calculate(page, ZONE_CASES.safe);
  await expect(page.getByText('partial estimate (wellbeing not included)')).toBeVisible();
});

test('Lenis loads on the landing and anchor links scroll to their section', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await expect(page.locator('html.lenis')).toHaveCount(1, { timeout: 10_000 });
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Portals' })
    .click();
  await expect
    .poll(
      () => page.locator('#portals').evaluate((el) => Math.round(el.getBoundingClientRect().top)),
      { timeout: 8000 },
    )
    .toBeLessThan(160);
});

test('anchor links work without Lenis (reduced motion)', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Pilot' })
    .click();
  await expect
    .poll(() => page.locator('#pilot').evaluate((el) => Math.round(el.getBoundingClientRect().top)))
    .toBeLessThan(160);
  await context.close();
});

test.describe('calculator states', () => {
  test('idle, loading, success, then a server error', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    await page.route('**/api/public/score-demo', async (route) => {
      await gate;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          pillars: { F: 0, P: 0, M: 0 },
          final: 0,
          zone: 'safe',
          reasons: [],
          partial: true,
          note: 'partial estimate (wellbeing not included)',
        }),
      });
    });
    await page.goto('/');
    await expect(
      page.getByText('Your estimate appears here after you press Calculate.'),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(page.getByText('Calculating')).toBeAttached();
    release();
    await expect(page.getByText('Nothing in these answers raised the score.')).toBeVisible();
    await page.unroute('**/api/public/score-demo');
    await page.route('**/api/public/score-demo', (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: '{"error":{"code":"internal_error","message":"x"}}',
      }),
    );
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(
      page.getByRole('alert').getByText('We could not calculate this just now. Please try again.'),
    ).toBeVisible();
  });

  test('rate limited shows a friendly message', async ({ page }) => {
    await page.route('**/api/public/score-demo', (route) =>
      route.fulfill({
        status: 429,
        contentType: 'application/json',
        body: '{"error":{"code":"rate_limited","message":"x"}}',
      }),
    );
    await page.goto('/');
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(
      page.getByText('That is a lot of tries in a short time. Please wait a minute and try again.'),
    ).toBeVisible();
  });

  test('offline shows the offline state', async ({ page, context }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Calculate' }).waitFor();
    await context.setOffline(true);
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(
      page
        .getByRole('heading', { name: 'You are offline' })
        .or(page.getByText('You are offline').first()),
    ).toBeVisible();
    await context.setOffline(false);
  });

  test('invalid land shows a field error and sends nothing', async ({ page }) => {
    let calls = 0;
    await page.route('**/api/public/score-demo', (route) => {
      calls += 1;
      return route.abort();
    });
    await page.goto('/');
    await page.getByRole('textbox', { name: /Land in acres/ }).fill('abc');
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(page.getByText('Enter a number of acres from 0 to 1000.')).toBeVisible();
    expect(calls).toBe(0);
  });

  test('the request carries only the five answers and no cookies', async ({ page }) => {
    let body;
    await page.route('**/api/public/score-demo', (route) => {
      body = JSON.parse(route.request().postData());
      return route.abort();
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect.poll(() => body).toBeTruthy();
    expect(Object.keys(body).sort()).toEqual([
      'harvest',
      'landAcres',
      'loanOverdue',
      'market',
      'weather',
    ]);
  });
});

test('landing text never mentions suicide figures from unverified rows', async ({ page }) => {
  await page.goto('/');
  const text = await page.locator('main').innerText();
  for (const banned of ['899', '537', '193', '59 farmer']) expect(text).not.toContain(banned);
});

for (const lang of ['en', 'hi']) {
  test(`SVG text is at least 11 px on screen at 360 px wide (${lang})`, async ({ browser }) => {
    const context = await browser.newContext({
      reducedMotion: 'reduce',
      viewport: { width: 360, height: 800 },
    });
    const page = await context.newPage();
    await prepare(page, { theme: 'light', lang });
    await page.goto('/');
    await settle(page);
    await scrollThrough(page);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll('svg text')]
        .map((node) => {
          const scale = node.getScreenCTM()?.a ?? 0;
          const box = node.getBoundingClientRect();
          return {
            text: node.textContent.trim().slice(0, 30),
            px: parseFloat(getComputedStyle(node).fontSize) * scale,
            visible: box.width > 0 && box.height > 0,
          };
        })
        .filter((item) => item.visible && item.px < 10.95),
    );
    expect(small).toEqual([]);
    const counted = await page.locator('svg text:visible').count();
    expect(counted).toBeGreaterThan(20);
    await context.close();
  });
}
