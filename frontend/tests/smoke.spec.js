import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

const screenshot = fileURLToPath(
  new URL('../../docs/screenshots/phase-0/home-light.png', import.meta.url),
);

test('placeholder loads and reaches the API', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'KrishiManas' })).toBeVisible();
  await expect(page.getByText('API: ok')).toBeVisible();
  await page.screenshot({ path: screenshot, fullPage: true });
});
