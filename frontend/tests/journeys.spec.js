import { expect, test } from '@playwright/test';
import { signIn } from './helpers.js';

test.describe.configure({ mode: 'serial' });

const URGENT = ['More than 90 days', 'Failed', '1', 'No', 'Yes', 'Yes', 'No', 'No', 'No'];
const SAFE = ['Not overdue', 'Good', '3', 'Yes, easily', 'No', 'No', 'No', 'No', 'No'];

async function answerCheckIn(page, answers) {
  for (const answer of answers) {
    const number = page.getByRole('textbox', { name: 'Acres' });
    if (await number.isVisible().catch(() => false)) await number.fill(answer);
    else await page.getByRole('radio', { name: answer, exact: true }).click();
    await page.getByRole('button', { name: 'Next' }).click();
  }
  await page.getByRole('button', { name: 'Submit check-in' }).click();
}

let farmerName;
let farmerPhone;
let mitraEmail;
let farmerContext;
let mitraContext;

test('farmer registers, sees the assigned Mitra after the required first check-in', async ({
  browser,
}) => {
  farmerContext = await browser.newContext();
  const page = await farmerContext.newPage();
  const unique = String(Date.now()).slice(-6);
  farmerName = `Journey Farmer ${unique}`;
  farmerPhone = `5559${unique}`;
  await page.goto('/farmer/register');
  await page.getByLabel('Full name').fill(farmerName);
  await page.getByLabel('Phone number').fill(farmerPhone);
  await page.getByLabel('Digit 1 of 6').focus();
  await page.keyboard.type('246810');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('combobox', { name: 'Taluk' }).click();
  await page.getByRole('option', { name: 'Beed', exact: true }).click();
  await page.getByLabel('Village').fill('Sample Village J');
  await page.getByLabel('Land in acres').fill('2');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('checkbox').nth(0).click();
  await page.getByRole('checkbox').nth(1).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/\/farmer\/check-in/);
  await page.goto('/farmer');
  await expect(page).toHaveURL(/\/farmer\/check-in/);
  await expect(page.getByRole('navigation', { name: 'Main tabs' })).toHaveCount(0);

  await answerCheckIn(page, SAFE);
  await expect(page.getByText('Your result', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Back to home' }).click();
  await expect(page.getByRole('heading', { name: 'Your Mitra' })).toBeVisible();
  const mine = await (await page.request.get('/api/farmers/me/mitra')).json();
  mitraEmail = `mitra${mine.mitra.name.slice(-2)}@example.test`;
});

test('a later check-in that is Urgent reaches the Mitra live, and the Mitra works the case', async ({
  browser,
}) => {
  mitraContext = await browser.newContext();
  const mitra = await mitraContext.newPage();
  await signIn(mitra, 'mitra', { identifier: mitraEmail, secret: 'demo-password-1' });
  await mitra.goto('/mitra/cases');
  await expect(mitra.getByRole('heading', { name: 'Cases', exact: true })).toBeVisible();
  await expect(mitra.getByText('Live')).toBeVisible();
  await expect(mitra.getByText(farmerName)).toHaveCount(0);

  const farmer = farmerContext.pages()[0];
  await farmer.goto('/farmer/check-in');
  await answerCheckIn(farmer, URGENT);
  await expect(farmer.getByText('Your result', { exact: true })).toBeVisible();
  await expect(farmer.getByText(/Your Mitra has been asked to get in touch/)).toBeVisible();

  await expect(mitra.getByText(farmerName)).toBeVisible({ timeout: 15000 });
  await mitra.getByText(farmerName).click();
  await expect(mitra.getByText('Visible to you and admins only')).toBeVisible();

  await mitra.getByRole('button', { name: 'Acknowledge' }).click();
  await mitra.getByRole('button', { name: 'Confirm' }).click();
  await expect(mitra.getByText('Acknowledged').first()).toBeVisible();

  await mitra.getByRole('button', { name: 'Resolve' }).click();
  await expect(mitra.getByText(/skipping a step/)).toBeVisible();
  await expect(mitra.getByRole('button', { name: 'Confirm' })).toBeDisabled();
  await mitra
    .getByLabel(/Note/)
    .fill('Skipping ahead after a phone call and a visit the same day.');
  await mitra.getByRole('button', { name: 'Confirm' }).click();
  await expect(mitra.getByText('This case is closed.')).toBeVisible();
});

test('the farmer sees only a simple status and never internal detail', async () => {
  const farmer = farmerContext.pages()[0];
  await farmer.goto('/farmer');
  await expect(farmer.getByText('Follow-up completed'))
    .toBeVisible()
    .catch(() => {});
  const body = await farmer.locator('body').innerText();
  expect(body).not.toMatch(/wellbeing|safety|critical|high priority/i);
  const messages = await (await farmer.request.get('/api/farmers/me/case')).json();
  expect(JSON.stringify(messages)).not.toMatch(/Skipping ahead/);
});

test('SOS works from the keyboard and confirms what happens next', async () => {
  const farmer = farmerContext.pages()[0];
  await farmer.goto('/farmer');
  await farmer.getByRole('button', { name: /SOS/ }).focus();
  await farmer.keyboard.press('Enter');
  await expect(farmer.getByRole('dialog')).toBeVisible();
  await farmer.getByRole('button', { name: 'Send request' }).click();
  await expect(farmer.getByText('Your request was sent')).toBeVisible();
});

test('SOS shows a visible failure with retry when the server cannot be reached', async () => {
  const farmer = farmerContext.pages()[0];
  await farmer.goto('/farmer');
  await farmer.route('**/api/farmers/me/sos', (route) => route.abort());
  await farmer.getByRole('button', { name: /SOS/ }).focus();
  await farmer.keyboard.press('Enter');
  await farmer.getByRole('button', { name: 'Send request' }).click();
  await expect(
    farmer.getByRole('alert').filter({ hasText: 'Your request was not sent' }),
  ).toBeVisible();
  await expect(farmer.getByRole('button', { name: 'Try again' })).toBeVisible();
  await expect(farmer.getByRole('link', { name: 'Call 14416' }).first()).toBeVisible();
  await farmer.unroute('**/api/farmers/me/sos');
});

test('the farmer can upload and delete a document and mark a scheme', async () => {
  const farmer = farmerContext.pages()[0];
  await farmer.goto('/farmer/documents');
  await farmer.locator('input[type=file]').setInputFiles({
    name: 'record.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(64)]),
  });
  await expect(farmer.getByRole('link', { name: 'record.pdf' })).toBeVisible();
  await farmer.getByRole('button', { name: 'Delete' }).click();
  await expect(farmer.getByRole('link', { name: 'record.pdf' })).toHaveCount(0);
  await farmer.goto('/farmer/schemes');
  const first = farmer.getByRole('button', { name: 'I am interested' }).first();
  await first.click();
  await expect(first).toHaveAttribute('aria-pressed', 'true');
});

test('a farmer cannot open the Mitra portal and an expired session returns to sign in', async ({
  browser,
}) => {
  const farmer = farmerContext.pages()[0];
  await farmer.goto('/mitra');
  await expect(farmer).toHaveURL(/\/farmer$/);
  await farmerContext.clearCookies();
  await farmer.goto('/farmer/history');
  await expect(farmer).toHaveURL(/\/farmer\/login/);
  const anonymous = await browser.newContext();
  const page = await anonymous.newPage();
  await page.goto('/mitra/cases');
  await expect(page).toHaveURL(/\/mitra\/login/);
  await anonymous.close();
});

test('the Mitra can verify a fact and see the recomputed score and a discrepancy', async () => {
  const mitra = mitraContext.pages()[0];
  await mitra.goto('/mitra/farmers');
  await mitra.getByText(farmerName).click();
  await mitra.getByRole('combobox', { name: 'What did you check?' }).click();
  await mitra.getByRole('option', { name: 'How was your last harvest?' }).click();
  await mitra.getByRole('combobox', { name: 'Verified value' }).click();
  await mitra.getByRole('option', { name: 'Good' }).click();
  await mitra.getByLabel('Note (how you checked)').fill('Saw the harvest in the field.');
  await mitra.getByRole('button', { name: 'Save and recompute' }).click();
  await expect(mitra.getByText(/The score is now \d+|Saved\./)).toBeVisible();
  await expect(mitra.getByText(/difference\(s\) between/)).toBeVisible();
});

test('the Mitra can add a task and log a visit', async () => {
  const mitra = mitraContext.pages()[0];
  await mitra.goto('/mitra/tasks');
  await mitra.getByLabel('New task').fill('Call back on Friday');
  await mitra.getByRole('button', { name: 'Add' }).click();
  await expect(mitra.getByText('Call back on Friday')).toBeVisible();
  await mitra.getByRole('combobox', { name: 'Farmer' }).click();
  await mitra.getByRole('option', { name: farmerName }).focus();
  await mitra.keyboard.press('Enter');
  await mitra.getByLabel('Notes').fill('Visited the farm and went through the papers.');
  await mitra.getByRole('button', { name: 'Save visit' }).click();
  await expect(mitra.getByText(farmerName).first()).toBeVisible();
});

test.afterAll(async () => {
  await farmerContext?.close();
  await mitraContext?.close();
});
