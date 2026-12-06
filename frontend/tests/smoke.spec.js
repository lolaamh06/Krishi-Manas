import { expect, test } from '@playwright/test';

test('landing loads and the API answers through the dev proxy', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const health = await request.get('/api/health');
  expect(await health.json()).toEqual({ status: 'ok', service: 'krishimanas-api' });
});
