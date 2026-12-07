import os from 'node:os';
import { fileURLToPath } from 'node:url';

const committed = (name) =>
  fileURLToPath(new URL(`../../docs/screenshots/${name}/`, import.meta.url));
// Committed screenshots are only rewritten on request: UPDATE_SCREENSHOTS=1. Normal runs write to a temp folder.
const target = (name) =>
  process.env.UPDATE_SCREENSHOTS ? committed(name) : `${os.tmpdir()}/km-shots/${name}/`;
export const shotsDir = target('phase-1');
export const phase2Dir = target('phase-2');
export const phase4Dir = target('phase-4');
export const phase5Dir = target('phase-5');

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

export const DEMO = {
  farmer: { identifier: '5550000001', secret: '123456' },
  mitra: { identifier: 'mitra01@example.test', secret: 'demo-password-1' },
  admin: { identifier: 'admin@example.test', secret: 'demo-password-1' },
};

/** Signs in through the real API. The browser context keeps the cookies, so the next page load is signed in. */
export async function signIn(page, role = 'farmer', credentials = DEMO[role]) {
  const csrf = await page.request.get('/api/auth/csrf');
  const { csrfToken } = await csrf.json();
  const response = await page.request.post('/api/auth/login', {
    headers: { 'x-csrf-token': csrfToken },
    data: credentials,
  });
  if (!response.ok()) throw new Error('Sign in failed for ' + role + ': ' + response.status());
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
