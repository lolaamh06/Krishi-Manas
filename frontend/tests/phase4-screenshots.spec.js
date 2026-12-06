import { test } from '@playwright/test';
import { phase4Dir, prepare, settle, signIn } from './helpers.js';

// Full-page captures use reduced motion so every chart is in its final state.
test.use({ reducedMotion: 'reduce' });
test.describe.configure({ mode: 'serial' });

const shot = (page, name) => page.screenshot({ path: `${phase4Dir}${name}.png`, fullPage: true });

async function open(page, { role, theme = 'light', lang = 'en', width, path }) {
  await prepare(page, { theme, lang });
  await page.setViewportSize({ width, height: 900 });
  if (role) await signIn(page, role);
  await page.goto(path);
  await settle(page);
}

const FARMER = [
  ['login', '/farmer/login', null],
  ['register', '/farmer/register', null],
  ['home', '/farmer', 'farmer'],
  ['history', '/farmer/history', 'farmer'],
  ['schemes', '/farmer/schemes', 'farmer'],
  ['documents', '/farmer/documents', 'farmer'],
  ['notifications', '/farmer/notifications', 'farmer'],
  ['profile', '/farmer/profile', 'farmer'],
];

for (const [name, path, role] of FARMER) {
  test(`farmer ${name} 414 light en`, async ({ page }) => {
    await open(page, { role, width: 414, path });
    await shot(page, `farmer-${name}-414-light-en`);
  });
}

for (const [theme, lang] of [
  ['dark', 'en'],
  ['light', 'hi'],
  ['dark', 'hi'],
]) {
  test(`farmer home 414 ${theme} ${lang}`, async ({ page }) => {
    await open(page, { role: 'farmer', theme, lang, width: 414, path: '/farmer' });
    await shot(page, `farmer-home-414-${theme}-${lang}`);
  });
}

test('farmer home 360 light en', async ({ page }) => {
  await open(page, { role: 'farmer', width: 360, path: '/farmer' });
  await shot(page, 'farmer-home-360-light-en');
});

test('farmer check-in question 414 light en', async ({ page }) => {
  await open(page, { role: 'farmer', width: 414, path: '/farmer/check-in' });
  await shot(page, 'farmer-checkin-question-414-light-en');
});

test('farmer check-in question 360 dark hi', async ({ page }) => {
  await open(page, {
    role: 'farmer',
    theme: 'dark',
    lang: 'hi',
    width: 360,
    path: '/farmer/check-in',
  });
  await shot(page, 'farmer-checkin-question-360-dark-hi');
});

test('farmer check-in safety question and result 414', async ({ page }) => {
  await open(page, { role: 'farmer', width: 414, path: '/farmer/check-in' });
  const answers = ['Not overdue', 'Good', '3', 'Yes, easily', 'No', 'No', 'No', 'No'];
  for (const answer of answers) {
    const number = page.getByRole('textbox', { name: 'Acres' });
    if (await number.isVisible().catch(() => false)) await number.fill(answer);
    else await page.getByRole('radio', { name: answer, exact: true }).click();
    await page.getByRole('button', { name: 'Next' }).click();
  }
  await settle(page);
  await shot(page, 'farmer-checkin-safety-question-414-light-en');
  await page.getByRole('radio', { name: 'Yes', exact: true }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await shot(page, 'farmer-checkin-review-414-light-en');
  await page.getByRole('button', { name: 'Submit check-in' }).click();
  await page.getByText('Your result', { exact: true }).waitFor();
  await settle(page);
  await shot(page, 'farmer-checkin-result-with-helpline-414-light-en');
});

test('mitra pages at 1280 and 768', async ({ page }) => {
  await open(page, { role: 'mitra', width: 1280, path: '/mitra' });
  await shot(page, 'mitra-dashboard-1280-light-en');
  const cases = await (await page.request.get('/api/cases?limit=50')).json();
  const farmers = await (await page.request.get('/api/mitras/me/farmers?limit=5')).json();
  const caseId = cases.items.find((c) => c.status !== 'resolved')?.id ?? cases.items[0].id;
  const paths = {
    'mitra-cases-1280-light-en': '/mitra/cases',
    'mitra-case-detail-1280-light-en': `/mitra/cases/${caseId}`,
    'mitra-farmer-detail-1280-light-en': `/mitra/farmers/${farmers.items[0].id}`,
    'mitra-tasks-1280-light-en': '/mitra/tasks',
    'mitra-analytics-1280-light-en': '/mitra/analytics',
  };
  for (const [name, path] of Object.entries(paths)) {
    await page.goto(path);
    await settle(page);
    await shot(page, name);
  }
  await page.setViewportSize({ width: 768, height: 900 });
  for (const [name, path] of [
    ['mitra-dashboard-768-light-en', '/mitra'],
    ['mitra-case-detail-768-light-en', `/mitra/cases/${caseId}`],
  ]) {
    await page.goto(path);
    await settle(page);
    await shot(page, name);
  }
});

for (const [theme, lang] of [
  ['dark', 'en'],
  ['light', 'hi'],
  ['dark', 'hi'],
]) {
  test(`mitra dashboard and case detail 1280 ${theme} ${lang}`, async ({ page }) => {
    await open(page, { role: 'mitra', theme, lang, width: 1280, path: '/mitra' });
    await shot(page, `mitra-dashboard-1280-${theme}-${lang}`);
    const cases = await (await page.request.get('/api/cases?limit=50')).json();
    const caseId = cases.items.find((c) => c.status !== 'resolved')?.id ?? cases.items[0].id;
    await page.goto(`/mitra/cases/${caseId}`);
    await settle(page);
    await shot(page, `mitra-case-detail-1280-${theme}-${lang}`);
  });
}
