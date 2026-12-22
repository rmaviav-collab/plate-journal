import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const PROJECT = 'demo-plate-journal';
const PASSWORD = 'plate-journal-test';

async function fillProfile(page: Page) {
  await page.getByLabel('גיל').fill('34');
  await page.getByLabel('גובה (ס״מ)').fill('165');
  await page.getByLabel('משקל (ק״ג)').fill('72');
  await page.getByRole('button', { name: 'שמירה וחישוב' }).click();
}

async function logApple(page: Page) {
  await page.getByRole('textbox', { name: /בחופשיות/ }).fill('תפוח');
  await page.getByRole('button', { name: /^תפוח ·/ }).click();
  await page.getByRole('button', { name: 'הוספה' }).click();
  await expect(page.getByTestId('eaten')).toHaveText('94');
}

/** What the server holds for a user (the emulator lets an "owner" read everything). */
async function serverDocs(uid: string) {
  const base = `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents/users/${uid}`;
  const headers = { Authorization: 'Bearer owner' };
  let count = 0;
  for (const sub of ['days', 'settings', 'usage']) {
    const res = await fetch(`${base}/${sub}`, { headers });
    count += (((await res.json()) as { documents?: unknown[] }).documents ?? []).length;
  }
  return count;
}

test('export downloads the journal as JSON and CSV', async ({ page }) => {
  await page.goto('/');
  await fillProfile(page);
  await logApple(page);
  const settings = page.getByRole('region', { name: 'הגדרות ונתונים' });

  const [json] = await Promise.all([
    page.waitForEvent('download'),
    settings.getByRole('button', { name: /JSON/ }).click(),
  ]);
  expect(json.suggestedFilename()).toMatch(/^plate-journal-\d{4}-\d{2}-\d{2}\.json$/);
  const data = JSON.parse(await readFile((await json.path())!, 'utf8'));
  expect(data.days[0].items[0].name).toBe('תפוח');

  const [csv] = await Promise.all([
    page.waitForEvent('download'),
    settings.getByRole('button', { name: /CSV/ }).click(),
  ]);
  expect(await readFile((await csv.path())!, 'utf8')).toContain('תפוח');
});

test('the privacy page opens from the footer', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'פרטיות ושימוש בנתונים' }).first().click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.getByRole('heading', { name: 'פרטיות ושימוש בנתונים' })).toBeVisible();
  await page.getByRole('link', { name: 'חזרה ליומן' }).first().click();
  await expect(page.getByRole('heading', { name: 'ברוכים הבאים ליומן הצלחת' })).toBeVisible();
});

test.describe('with an account', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('deleting the account removes it and everything on the server', async ({ page }, info) => {
    const email = `del-${info.project.name}-${Date.now()}@example.com`;
    await page.goto('/');
    await page.getByRole('button', { name: 'חשבון חדש' }).click();
    await page.getByLabel('מייל').fill(email);
    await page.getByLabel(/^סיסמה/).fill(PASSWORD);
    await page.getByRole('button', { name: 'יצירת חשבון' }).click();
    await fillProfile(page);
    await logApple(page);

    const signIn = await fetch(
      'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password: PASSWORD, returnSecureToken: true }),
      },
    );
    const uid = ((await signIn.json()) as { localId: string }).localId;
    expect(uid).toBeTruthy();
    await expect.poll(() => serverDocs(uid)).toBeGreaterThanOrEqual(2);

    const settings = page.getByRole('region', { name: 'הגדרות ונתונים' });
    await settings.getByRole('button', { name: 'מחיקת החשבון…' }).click();
    await settings.getByLabel(/לאישור, כתבו/).fill('מחיקה');
    await settings.getByLabel('הסיסמה של החשבון').fill('not-my-password');
    await settings.getByRole('button', { name: 'למחוק לתמיד' }).click();
    await expect(settings.getByRole('alert')).toHaveText('המייל או הסיסמה לא נכונים.');
    expect(await serverDocs(uid)).toBeGreaterThanOrEqual(2);

    await settings.getByLabel('הסיסמה של החשבון').fill(PASSWORD);
    await settings.getByRole('button', { name: 'למחוק לתמיד' }).click();
    await expect(page.getByRole('heading', { name: 'כניסה ליומן הצלחת' })).toBeVisible();
    expect(await serverDocs(uid)).toBe(0);

    await page.getByLabel('מייל').fill(email);
    await page.getByLabel('סיסמה').fill(PASSWORD);
    await page.getByRole('button', { name: 'התחברות', exact: true }).last().click();
    await expect(page.getByRole('alert')).toHaveText('המייל או הסיסמה לא נכונים.');
  });
});
