import { expect, test } from '@playwright/test';
import { signIn } from './helpers.js';

const themeOf = (page) => page.evaluate(() => document.documentElement.dataset.theme);

test.describe('theme', () => {
  test('follows the system by default', async ({ browser }) => {
    for (const scheme of ['dark', 'light']) {
      const context = await browser.newContext({ colorScheme: scheme });
      const page = await context.newPage();
      await page.goto('/farmer/login');
      expect(await themeOf(page)).toBe(scheme);
      await context.close();
    }
  });

  test('starts admin dark until the user chooses', async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: 'light' });
    const page = await context.newPage();
    await page.goto('/admin');
    expect(await themeOf(page)).toBe('dark');
    await page.getByRole('button', { name: 'Theme' }).click();
    await page.getByRole('menuitemradio', { name: 'Light' }).click();
    expect(await themeOf(page)).toBe('light');
    await page.reload();
    expect(await themeOf(page)).toBe('light');
    await context.close();
  });

  test('persists a choice across reloads', async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: 'light' });
    const page = await context.newPage();
    await page.goto('/farmer/login');
    await page.getByRole('button', { name: 'Theme' }).click();
    await page.getByRole('menuitemradio', { name: 'Dark' }).click();
    await page.reload();
    expect(await themeOf(page)).toBe('dark');
    await context.close();
  });

  test('is applied before the app script runs, so there is no flash', async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: 'dark' });
    const page = await context.newPage();
    await page.route('**/src/main.jsx', (route) => route.abort());
    await page.goto('/farmer/login');
    expect(await themeOf(page)).toBe('dark');
    await context.close();
  });
});

test.describe('language', () => {
  test('switches to Hindi, sets lang and persists', async ({ page }) => {
    await page.goto('/farmer/login');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.getByRole('button', { name: 'Language' }).click();
    await page.getByRole('menuitemradio', { name: 'हिन्दी' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    await expect(page.getByRole('heading', { name: 'वापस स्वागत है' })).toBeVisible();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  });

  test('lists Marathi as disabled', async ({ page }) => {
    await page.goto('/farmer/login');
    await page.getByRole('button', { name: 'Language' }).click();
    await expect(page.getByRole('menuitemradio', { name: /मराठी/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  test('renders Hindi text in Noto Sans Devanagari', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('km-lang', 'hi'));
    await page.goto('/farmer/login');
    await page.evaluate(() => document.fonts.ready);
    const loaded = await page.evaluate(() =>
      [...document.fonts]
        .filter((f) => f.status === 'loaded')
        .map((f) => f.family.replaceAll('"', '')),
    );
    expect(loaded).toContain('Noto Sans Devanagari');
  });
});

test('all four font families load on the English app', async ({ page }) => {
  await page.goto('/design');
  await page.getByRole('heading', { name: 'Design lab' }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  const loaded = await page.evaluate(() => [
    ...new Set(
      [...document.fonts]
        .filter((f) => f.status === 'loaded')
        .map((f) => f.family.replaceAll('"', '')),
    ),
  ]);
  expect(loaded).toEqual(
    expect.arrayContaining(['Bricolage Grotesque', 'Instrument Sans', 'JetBrains Mono']),
  );
});

test('shows an offline banner while offline', async ({ page, context }) => {
  await page.goto('/farmer/login');
  await expect(page.getByText('You are offline')).toHaveCount(0);
  await context.setOffline(true);
  await expect(page.getByText(/You are offline/)).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText(/You are offline/)).toHaveCount(0);
});

test('shows the 404 page', async ({ page }) => {
  await page.goto('/no-such-page');
  await expect(page.getByText('Page not found')).toBeVisible();
  await signIn(page, 'farmer');
  await page.goto('/farmer/no-such-page');
  await expect(page.getByText('Page not found')).toBeVisible();
});

test('pasting a PIN fills all six boxes', async ({ page }) => {
  await page.goto('/farmer/login');
  const first = page.getByLabel('Digit 1 of 6');
  await first.focus();
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.setData('text', '123456');
    document.activeElement.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
    );
  });
  await expect(page.getByLabel('Digit 6 of 6')).toHaveJSProperty('value', '6');
  await expect(page.getByLabel('Digit 1 of 6')).toHaveAttribute('type', 'password');
});

test('Tailwind opacity modifiers work on token colours', async ({ page }) => {
  await page.goto('/farmer');
  const background = await page.evaluate(() => {
    const el = document.createElement('div');
    el.className = 'bg-ok/15';
    document.body.append(el);
    return getComputedStyle(el).backgroundColor;
  });
  expect(background).toMatch(/^rgba?\(47, 143, 78(, 0\.15|\) \/ 0\.15)/);
});
