import { fileURLToPath } from 'node:url';

export const shotsDir = fileURLToPath(new URL('../../docs/screenshots/phase-1/', import.meta.url));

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
