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

function isoDaysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toLocaleDateString('sv-SE');
}

async function open(page: Page, yesterdayItems: unknown[] = []) {
  await page.goto('/');
  await page.evaluate(
    ({ p, date, items }) => {
      localStorage.setItem('pj:profile', JSON.stringify(p));
      localStorage.setItem(
        'pj:day:' + date,
        JSON.stringify({ date, items, waterLiters: 0, workouts: [] }),
      );
    },
    { p: PROFILE, date: isoDaysAgo(1), items: yesterdayItems },
  );
  await page.reload();
  await expect(page.getByTestId('goal-message')).toBeVisible();
}

const n = (kcal: number) => ({
  kcal,
  protein: 0,
  carbs: 0,
  fat: 0,
  sugar: 0,
  fiber: 0,
  sodium: 0,
  calcium: 0,
  iron: 0,
  potassium: 0,
  vitaminC: 0,
  b12: 0,
});

test('manual entry is kept in my foods and survives a reload', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /הזנה ידנית/ }).click();
  await page.getByLabel('שם המזון').fill('פשטידת ירקות של אמא');
  await page.getByLabel('קלוריות ליחידה').fill('230');
  await page.getByLabel('יחידה (לא חובה)').fill('ריבוע');
  await page.getByText('ערכים נוספים (לא חובה)').click();

  await page.waitForTimeout(600);
  const scan = await new AxeBuilder({ page }).analyze();
  expect(scan.violations).toEqual([]);

  await page.getByRole('button', { name: 'הוספה ליומן' }).click();
  await expect(page.getByTestId('eaten')).toHaveText('230');

  await page.reload();
  await page.getByText('המזונות שלי (1)').click();
  await page.getByRole('button', { name: 'הוספת פשטידת ירקות של אמא' }).click();
  await expect(page.getByTestId('eaten')).toHaveText('460');
});

test('edits an item and copies a meal from yesterday', async ({ page }) => {
  const item = (id: string, name: string, meal: string, kcal: number) => ({
    id,
    name,
    meal,
    perUnit: n(kcal),
    quantity: 1,
    quality: 'good',
    produce: false,
    source: 'database',
    createdAt: 1,
  });
  await open(page, [
    item('a', 'שיבולת שועל', 'breakfast', 150),
    item('b', 'בננה', 'breakfast', 105),
  ]);

  const breakfast = page.getByRole('region', { name: 'בוקר', exact: true });
  await breakfast.getByRole('button', { name: /העתקת בוקר מאתמול/ }).click();
  await expect(page.getByTestId('eaten')).toHaveText('255');

  await breakfast.getByRole('button', { name: 'עריכת בננה' }).click();
  await page.getByLabel('כמות').fill('2');
  await page.getByRole('combobox', { name: 'ארוחה' }).selectOption('morningSnack');

  await page.waitForTimeout(600);
  const scan = await new AxeBuilder({ page }).analyze();
  expect(scan.violations).toEqual([]);

  await page.getByRole('button', { name: 'שמירה', exact: true }).click();
  await expect(page.getByRole('region', { name: 'ארוחת עשר' }).getByText('2 × בננה')).toBeVisible();
  await expect(page.getByTestId('eaten')).toHaveText('360');
});
