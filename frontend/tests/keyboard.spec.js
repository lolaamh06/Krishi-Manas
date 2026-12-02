import { expect, test } from '@playwright/test';
import { shotsDir } from './helpers.js';

test('a keyboard user can Tab through the farmer home page and always sees a focus ring', async ({
  page,
}) => {
  await page.goto('/farmer');
  await page.getByRole('heading', { name: 'Home' }).waitFor();
  await page.addStyleTag({ content: 'nav[aria-label="Dev only"] { display: none !important; }' });

  const stops = [];
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => {
      const el = document.activeElement;
      const style = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      return {
        name: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 40),
        outlineStyle: style.outlineStyle,
        outlineWidth: parseFloat(style.outlineWidth),
        visible: box.width > 0 && box.height > 0,
        tag: el.tagName,
      };
    });
    stops.push(stop);
    if (i === 7) {
      const box = await page.evaluate(() => {
        const { x, y, width, height } = document.activeElement.getBoundingClientRect();
        return { x, y, width, height };
      });
      await page.screenshot({
        path: `${shotsDir}focus-ring-farmer.png`,
        clip: {
          x: Math.max(0, box.x - 120),
          y: Math.max(0, box.y - 90),
          width: 360,
          height: 180,
        },
      });
    }
  }

  const real = stops.filter((s) => s.tag !== 'BODY');
  expect(real.length).toBeGreaterThanOrEqual(8);
  for (const stop of real) {
    expect(stop.visible, `${stop.name} is visible`).toBe(true);
    expect(stop.outlineStyle, `${stop.name} has an outline`).not.toBe('none');
    expect(stop.outlineWidth, `${stop.name} outline width`).toBeGreaterThanOrEqual(2);
  }
  const names = real.map((s) => s.name).join(' | ');
  expect(names).toContain('Skip to content');
  expect(names).toContain('Check-in');
  expect(names).toContain('Call 14416');
});
