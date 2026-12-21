import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const PROFILE = {
  sex: 'female',
  age: 34,
  heightCm: 165,
  weightKg: 72,
  activity: 'light',
  goal: 'lose',
};

async function openWithProfile(page: Page) {
  await page.goto('/');
  await page.evaluate((p) => localStorage.setItem('pj:profile', JSON.stringify(p)), PROFILE);
  await page.reload();
  await expect(page.getByTestId('goal-message')).toContainText('נשארו');
}

async function logFood(page: Page, text: string, suggestion: RegExp) {
  await page.getByRole('textbox', { name: /בחופשיות/ }).fill(text);
  await page.getByRole('button', { name: suggestion }).click();
  await page.getByRole('button', { name: 'הוספה' }).click();
}

test('logs a meal from free text, keeps the rest, and remembers it after reload', async ({
  page,
}) => {
  await openWithProfile(page);
  const box = page.getByRole('textbox', { name: /בחופשיות/ });
  await box.fill('2 פרוסות לחם מלא עם גבינה לבנה וחצי אבוקדו');
  await page.getByRole('button', { name: /^לחם מלא/ }).click();
  await expect(page.getByLabel('כמה יחידות?')).toHaveValue('2');
  await page.getByRole('button', { name: 'הוספה' }).click();
  await expect(box).toHaveValue('גבינה לבנה וחצי אבוקדו');

  await page.getByRole('button', { name: /^אבוקדו/ }).click();
  await expect(page.getByLabel('כמה יחידות?')).toHaveValue('0.5');
  await page.getByRole('button', { name: 'הוספה' }).click();
  await expect(box).toHaveValue('גבינה לבנה');

  await expect(page.getByTestId('eaten')).toHaveText('262');
  await expect(page.getByRole('img', { name: /הצלחת של היום: 2 פריטים/ })).toBeVisible();

  await page.reload();
  await expect(page.getByTestId('eaten')).toHaveText('262');
  await expect(page.getByTestId('streak')).toHaveText('1');
});

test('day summary appears after dinner', async ({ page }) => {
  await openWithProfile(page);
  await expect(page.getByText(/יופיעו כאן אחרי שתרשמי ארוחת ערב/)).toBeVisible();
  await page.getByRole('button', { name: 'ערב', exact: true }).click();
  await logFood(page, 'שקשוקה', /^שקשוקה/);
  await expect(page.getByRole('heading', { name: /סיכום היום:/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'רעיונות למחר' })).toBeVisible();
});

test('water bottle fills and encourages', async ({ page }) => {
  await openWithProfile(page);
  const bottle = page.getByRole('button', { name: /הוספת חצי ליטר/ });
  await bottle.click();
  await expect(page.getByText('חצי ליטר ראשון, התחלה מצוינת')).toBeVisible();
  await bottle.click();
  await expect(page.getByTestId('water')).toContainText('1');
});

for (const scheme of ['light', 'dark'] as const) {
  test(`has no automatically detectable accessibility problems (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await openWithProfile(page);
    await logFood(page, 'תפוח', /^תפוח ·/);
    await page.waitForTimeout(600); // let the message finish its entrance animation
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const problems = results.violations.flatMap((v) =>
      v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`),
    );
    expect(problems).toEqual([]);
  });
}

test('every button is at least 44 px', async ({ page }) => {
  await openWithProfile(page);
  await page.getByRole('textbox', { name: /בחופשיות/ }).fill('לחם');
  await expect(page.getByRole('button', { name: /^לחם/ }).first()).toBeVisible();
  for (const btn of await page.getByRole('button').all()) {
    if (!(await btn.isVisible())) continue;
    const box = await btn.boundingBox();
    expect(Math.round(box?.height ?? 0), await btn.innerText()).toBeGreaterThanOrEqual(44);
    expect(Math.round(box?.width ?? 0), await btn.innerText()).toBeGreaterThanOrEqual(44);
  }
});
