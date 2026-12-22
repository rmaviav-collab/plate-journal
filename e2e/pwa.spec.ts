import { expect, test } from '@playwright/test';

test('is installable: manifest with Hebrew name, RTL and icons', async ({ page, request }) => {
  await page.goto('/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = await (await request.get(href!)).json();
  expect(manifest).toMatchObject({
    name: 'יומן הצלחת',
    lang: 'he',
    dir: 'rtl',
    display: 'standalone',
    start_url: '/',
  });
  const sizes = manifest.icons.map(
    (i: { sizes: string; purpose: string }) => `${i.sizes} ${i.purpose}`,
  );
  expect(sizes).toEqual(expect.arrayContaining(['192x192 any', '512x512 any', '512x512 maskable']));
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
});

test('opens and logs food with no internet after the first visit', async ({ page, context }) => {
  await page.goto('/');
  await page.getByLabel('גיל').fill('34');
  await page.getByLabel('גובה (ס״מ)').fill('165');
  await page.getByLabel('משקל (ק״ג)').fill('72');
  await page.getByRole('button', { name: 'שמירה וחישוב' }).click();
  // Wait until the offline worker has saved the app on the device.
  await page.evaluate('navigator.serviceWorker.ready.then(() => true)');

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'הארוחות של היום' })).toBeVisible();
  await expect(page.getByText(/אין חיבור לאינטרנט. אפשר להמשיך לרשום/)).toBeVisible();
  await page.getByRole('textbox', { name: /בחופשיות/ }).fill('תפוח');
  await page.getByRole('button', { name: /^תפוח ·/ }).click();
  await page.getByRole('button', { name: 'הוספה' }).click();
  await expect(page.getByTestId('eaten')).toHaveText('94');

  // Other pages open offline too.
  await page.goto('/privacy');
  await expect(page.getByRole('heading', { name: 'פרטיות ושימוש בנתונים' })).toBeVisible();
  await context.setOffline(false);
});
