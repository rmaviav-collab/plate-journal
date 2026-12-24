import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Every screen, in both themes, against WCAG 2.2 A/AA.
const PROFILE = {
  sex: 'female',
  age: 34,
  heightCm: 165,
  weightKg: 72,
  activity: 'light',
  goal: 'lose',
};

async function audit(page: Page) {
  await page.waitForTimeout(700); // let entrance animations finish
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  return results.violations.flatMap((v) =>
    v.nodes.map(
      (n) =>
        `${v.id} (${v.impact}): ${n.target.join(' ')} – ${n.failureSummary?.split('\n')[1] ?? ''}`,
    ),
  );
}

async function withProfile(page: Page, theme: string) {
  await page.addInitScript(
    ([p, t]) => {
      localStorage.setItem('pj:profile', p!);
      localStorage.setItem('pj:theme', t!);
    },
    [JSON.stringify(PROFILE), theme],
  );
}

for (const theme of ['light', 'dark']) {
  test.describe(`${theme} theme`, () => {
    test('journal with food, water, sport and an open edit', async ({ page }) => {
      await withProfile(page, theme);
      await page.goto('/');
      await page.getByRole('textbox', { name: /בחופשיות/ }).fill('תפוח');
      await page.getByRole('button', { name: /^תפוח ·/ }).click();
      await page.getByRole('button', { name: 'הוספה' }).click();
      await page.getByRole('button', { name: /הוספת חצי ליטר מים/ }).click();
      await page.getByRole('button', { name: 'הוספת פעילות' }).click();
      await page.getByRole('button', { name: /^עריכת תפוח/ }).click();
      expect(await audit(page)).toEqual([]);
    });

    test('manual entry, my foods and the delete confirmation', async ({ page }) => {
      await withProfile(page, theme);
      await page.goto('/');
      await page.getByRole('button', { name: /לא מצאת\? הזנה ידנית/ }).click();
      await page.getByRole('button', { name: /^מחיקת הנתונים/ }).click();
      expect(await audit(page)).toEqual([]);
    });

    test('welcome form', async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('pj:theme', t), theme);
      await page.goto('/');
      await page.getByRole('button', { name: 'שמירה וחישוב' }).click(); // show the errors too
      expect(await audit(page)).toEqual([]);
    });

    test('privacy page', async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('pj:theme', t), theme);
      await page.goto('/privacy');
      expect(await audit(page)).toEqual([]);
    });

    test.describe('signed out', () => {
      test.use({ storageState: { cookies: [], origins: [] } });
      test('sign-in screen, with an error showing', async ({ page }) => {
        await page.addInitScript((t) => localStorage.setItem('pj:theme', t), theme);
        await page.goto('/');
        await page.getByRole('button', { name: 'התחברות', exact: true }).last().click();
        expect(await audit(page)).toEqual([]);
      });
    });
  });
}

test('the whole journal can be used with the keyboard alone', async ({ page }) => {
  await withProfile(page, 'light');
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'דילוג לתוכן' })).toBeFocused();
  await page.keyboard.press('Enter');
  const box = page.getByRole('textbox', { name: /בחופשיות/ });
  for (
    let i = 0;
    i < 15 && !(await box.evaluate((el) => el === el.ownerDocument.activeElement));
    i++
  )
    await page.keyboard.press('Tab');
  await expect(box).toBeFocused();
  await page.keyboard.type('תפוח');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: /^תפוח ·/ }).first()).toBeFocused();
  await page.keyboard.press('Enter');
  const add = page.getByRole('button', { name: 'הוספה' });
  for (
    let i = 0;
    i < 10 && !(await add.evaluate((el) => el === el.ownerDocument.activeElement));
    i++
  )
    await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('eaten')).toHaveText('94');
});
