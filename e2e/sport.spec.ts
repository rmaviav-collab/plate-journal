import { expect, test } from '@playwright/test';

test('logs a workout as a bonus and keeps it after reload', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() =>
    localStorage.setItem(
      'pj:profile',
      JSON.stringify({
        sex: 'female',
        age: 34,
        heightCm: 165,
        weightKg: 72,
        activity: 'light',
        goal: 'lose',
      }),
    ),
  );
  await page.reload();
  const sport = page.getByRole('region', { name: 'תנועה' });
  await sport.getByRole('button', { name: 'שחייה' }).click();
  await sport.getByRole('button', { name: '45 דק׳' }).click();
  await sport.getByRole('button', { name: 'הוספת פעילות' }).click();

  // (6 − 1) × 72 kg × 0.75 h = 270
  await expect(page.getByTestId('sport-bonus')).toHaveText('+270');
  await expect(page.getByTestId('goal-message')).toContainText('נשארו 1,460');

  await page.reload();
  await expect(page.getByTestId('week-minutes')).toHaveText('45');
  await expect(page.getByRole('list', { name: 'הפעילות של היום' })).toContainText('שחייה · 45 דק׳');
});
