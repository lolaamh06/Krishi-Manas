import { fileURLToPath } from 'node:url';

export const shotsDir = fileURLToPath(new URL('../../docs/screenshots/phase-1/', import.meta.url));
export const phase2Dir = fileURLToPath(new URL('../../docs/screenshots/phase-2/', import.meta.url));

/** Start a page with a stored theme and language, before any script runs. */
export async function prepare(page, { theme, lang = 'en' }) {
  await page.addInitScript(
    ({ theme: storedTheme, lang: storedLang }) => {
      try {
        window.localStorage.setItem('km-theme', storedTheme);
        window.localStorage.setItem('km-lang', storedLang);
      } catch {
        /* storage unavailable */
      }
    },
    { theme, lang },
  );
}

/** Hide the development-only role switcher so screenshots show the real layout. */
export async function hideDevTools(page) {
  await page.addStyleTag({
    content:
      'nav[data-dev-tools], nav[aria-label="Dev only"], nav[aria-label="केवल डेवलपर"] { display: none !important; }',
  });
}

/** Wait for fonts, entrance animations and chart draw-in to finish. */
export async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
}

/** Scroll the whole page once so every scroll-triggered reveal has run, then return to the top. */
export async function scrollThrough(page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = 500;
  for (let y = 0; y < height; y += step) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(120);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
}

/** Fill the calculator with answers and press Calculate. */
export async function calculate(page, { loan, harvest, land, market, weather }) {
  const form = page.getByRole('form', { name: /Score calculator|स्कोर कैलकुलेटर/ });
  await form.getByRole('combobox').click();
  await page.getByRole('option', { name: loan }).click();
  await form.getByRole('radio', { name: harvest, exact: true }).click();
  await form.getByRole('textbox').fill(land);
  await form.getByRole('radio', { name: market, exact: true }).click();
  await form.getByRole('radio', { name: weather, exact: true }).click();
  await form.getByRole('button', { name: /Calculate|गणना करें/ }).click();
}

export const ZONE_CASES = {
  safe: { loan: 'Not overdue', harvest: 'Good', land: '3', market: 'Active', weather: 'None' },
  watch: { loan: '31 to 90 days', harvest: 'Partial', land: '5', market: 'Low', weather: 'None' },
  urgent: {
    loan: 'Over 90 days',
    harvest: 'Failed',
    land: '1',
    market: 'Inactive',
    weather: 'Drought',
  },
};
