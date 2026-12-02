import { expect, test } from '@playwright/test';

test('landing placeholder loads and reaches the API', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'KrishiManas' })).toBeVisible();
  await expect(page.getByText('API: ok')).toBeVisible();
});
