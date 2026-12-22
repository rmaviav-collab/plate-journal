import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('first visit: fill in details, then log and earn a surprise badge', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'ברוכים הבאים ליומן הצלחת' })).toBeVisible();

  const scan = await new AxeBuilder({ page }).analyze();
  expect(scan.violations).toEqual([]);

  await page.getByLabel('גיל').fill('34');
  await page.getByLabel('גובה (ס״מ)').fill('165');
  await page.getByLabel('משקל (ק״ג)').fill('72');
  await page.getByLabel('פעילות גופנית').selectOption('light');
  await page.getByRole('button', { name: 'שמירה וחישוב' }).click();

  await expect(page.getByTestId('goal-message')).toContainText('נשארו');
  await expect(page.getByRole('heading', { name: 'התגים שלך' })).toHaveCount(0);

  await page.getByRole('textbox', { name: /בחופשיות/ }).fill('תפוח');
  await page.getByRole('button', { name: /^תפוח ·/ }).click();
  await page.getByRole('button', { name: 'הוספה' }).click();
  await expect(page.getByText('הפתעה! קיבלת תג: רישום ראשון')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'התגים שלך' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'התגים שלך' })).toBeVisible();
});

test('changing weight updates the target everywhere', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() =>
    localStorage.setItem(
      'pj:profile',
      JSON.stringify({
        sex: 'male',
        age: 40,
        heightCm: 180,
        weightKg: 95,
        activity: 'moderate',
        goal: 'lose',
      }),
    ),
  );
  await page.reload();
  const target = page.getByTestId('profile-target');
  const before = await target.textContent();

  await page.getByRole('button', { name: 'שינוי משקל' }).click();
  await page.getByLabel('משקל חדש בק״ג').fill('92');
  await page.getByRole('button', { name: 'שמירה', exact: true }).click();
  await expect(page.getByText(/ירידה של 3 ק״ג!/)).toBeVisible();
  await expect(target).not.toHaveText(before ?? '');
  await expect(page.getByLabel('משקל (ק״ג)')).toHaveValue('92');

  await page.waitForTimeout(600);
  const scan = await new AxeBuilder({ page }).analyze();
  expect(scan.violations).toEqual([]);
});
