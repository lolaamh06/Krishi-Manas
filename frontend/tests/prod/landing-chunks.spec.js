import { expect, test } from '@playwright/test';

test('production landing first load requests no chart, Recharts or portal chunk', async ({
  page,
}) => {
  const requested = [];
  page.on('request', (request) => {
    if (request.url().endsWith('.js')) requested.push(new URL(request.url()).pathname);
  });
  await page.goto('/');
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.waitForLoadState('networkidle');
  const names = requested.map((path) => path.split('/').pop());
  for (const banned of [
    /^FarmerPortal/,
    /^MitraPortal/,
    /^AdminPortal/,
    /recharts/i,
    /^ui-/,
    /chart/i,
  ]) {
    expect(
      names.filter((name) => banned.test(name)),
      String(banned),
    ).toEqual([]);
  }
  expect(names.some((name) => /^LandingPortal/.test(name))).toBe(true);
});

test('production landing gets Lenis, GSAP and the 3D scene only after load', async ({ page }) => {
  const requested = [];
  page.on('request', (request) => {
    if (request.url().endsWith('.js')) requested.push(request.url().split('/').pop());
  });
  await page.goto('/');
  await page.getByRole('heading', { level: 1 }).waitFor();
  const early = [...requested];
  expect(early.filter((name) => /^(lenis|gsap|ScrollTrigger|PlotsScene)/.test(name))).toEqual([]);
  await expect
    .poll(() => requested.some((name) => /^PlotsScene/.test(name)), { timeout: 15_000 })
    .toBe(true);
  await expect
    .poll(() => requested.some((name) => /^lenis/.test(name)), { timeout: 15_000 })
    .toBe(true);
});
