import { expect, test } from '@playwright/test';

// Real sign-in flow against the local emulators (they start empty on every run).
test.use({ storageState: { cookies: [], origins: [] } });

const PASSWORD = 'plate-journal-test';

test('create an account, log food, and find it again after signing back in', async ({
  page,
}, info) => {
  const email = `e2e-${info.project.name}-${Date.now()}@example.com`;
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'כניסה ליומן הצלחת' })).toBeVisible();

  await page.getByRole('button', { name: 'חשבון חדש' }).click();
  await page.getByLabel('מייל').fill(email);
  await page.getByLabel(/^סיסמה/).fill(PASSWORD);
  await page.getByRole('button', { name: 'יצירת חשבון' }).click();

  await expect(page.getByRole('heading', { name: 'ברוכים הבאים ליומן הצלחת' })).toBeVisible();
  await page.getByLabel('גיל').fill('34');
  await page.getByLabel('גובה (ס״מ)').fill('165');
  await page.getByLabel('משקל (ק״ג)').fill('72');
  await page.getByRole('button', { name: 'שמירה וחישוב' }).click();
  await expect(page.getByTestId('account-line')).toContainText(email);

  await page.getByRole('textbox', { name: /בחופשיות/ }).fill('תפוח');
  await page.getByRole('button', { name: /^תפוח ·/ }).click();
  await page.getByRole('button', { name: 'הוספה' }).click();
  await expect(page.getByTestId('eaten')).toHaveText('94');
  // Give Firestore a moment to send the change to the (local) server.
  await page.waitForTimeout(1500);

  await page.getByRole('button', { name: /^יציאה מהחשבון/ }).click();
  await expect(page.getByRole('heading', { name: 'כניסה ליומן הצלחת' })).toBeVisible();

  await page.getByLabel('מייל').fill(email);
  await page.getByLabel('סיסמה').fill(PASSWORD);
  await page.getByRole('button', { name: 'התחברות', exact: true }).last().click();
  await expect(page.getByTestId('eaten')).toHaveText('94');
});

test('wrong password shows a clear message', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('מייל').fill('nobody@example.com');
  await page.getByLabel('סיסמה').fill('wrong-password');
  await page.getByRole('button', { name: 'התחברות', exact: true }).last().click();
  await expect(page.getByRole('alert')).toHaveText('המייל או הסיסמה לא נכונים.');
});

test('a device journal moves into a new account', async ({ page }, info) => {
  await page.goto('/');
  await page.getByRole('button', { name: /להמשיך בלי חשבון/ }).click();
  await page.getByLabel('גיל').fill('40');
  await page.getByLabel('גובה (ס״מ)').fill('170');
  await page.getByLabel('משקל (ק״ג)').fill('80');
  await page.getByRole('button', { name: 'שמירה וחישוב' }).click();
  await page.getByRole('button', { name: /הוספת חצי ליטר מים/ }).click();

  await page.getByRole('button', { name: 'התחברות', exact: true }).click();
  await page.getByRole('button', { name: 'חשבון חדש' }).click();
  await page.getByLabel('מייל').fill(`move-${info.project.name}-${Date.now()}@example.com`);
  await page.getByLabel(/^סיסמה/).fill(PASSWORD);
  await page.getByRole('button', { name: 'יצירת חשבון' }).click();

  await expect(page.getByText(/היומן מהמכשיר הזה עבר לחשבון/)).toBeVisible();
  await expect(page.getByTestId('water')).toHaveText('0.5 ל׳');
  await expect(page.getByLabel('משקל (ק״ג)')).toHaveValue('80');
});

test('logging while offline syncs when the connection returns', async ({
  page,
  context,
  browser,
}, info) => {
  const email = `offline-${info.project.name}-${Date.now()}@example.com`;
  await page.goto('/');
  await page.getByRole('button', { name: 'חשבון חדש' }).click();
  await page.getByLabel('מייל').fill(email);
  await page.getByLabel(/^סיסמה/).fill(PASSWORD);
  await page.getByRole('button', { name: 'יצירת חשבון' }).click();
  await page.getByLabel('גיל').fill('34');
  await page.getByLabel('גובה (ס״מ)').fill('165');
  await page.getByLabel('משקל (ק״ג)').fill('72');
  await page.getByRole('button', { name: 'שמירה וחישוב' }).click();
  await expect(page.getByTestId('goal-message')).toBeVisible();

  await context.setOffline(true);
  await page.getByRole('button', { name: /הוספת חצי ליטר מים/ }).click();
  await page.getByRole('button', { name: /הוספת חצי ליטר מים/ }).click();
  await expect(page.getByTestId('water')).toHaveText('1 ל׳');
  await expect(page.getByText(/השמירה נכשלה/)).toHaveCount(0);
  await context.setOffline(false);
  await page.waitForTimeout(2500);

  // Another "device": a fresh browser with no local copy reads what reached the server.
  const other = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const second = await other.newPage();
  await second.goto('/');
  await second.getByLabel('מייל').fill(email);
  await second.getByLabel('סיסמה').fill(PASSWORD);
  await second.getByRole('button', { name: 'התחברות', exact: true }).last().click();
  await expect(second.getByTestId('water')).toHaveText('1 ל׳');
  await other.close();
});
