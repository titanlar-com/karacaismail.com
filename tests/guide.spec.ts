import { test, expect } from '@playwright/test';

const path = '/bireysel-yazilim-rehberi/';

test('Rehber 320 pikselde filtrelenir ve sıfırlanır', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(path);
  const items = page.locator('[data-platform]:visible');
  await expect(items).toHaveCount(54);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByLabel('Platform ara').fill('zzzzzzzzzz');
  await expect(items).toHaveCount(0);
  await page.getByRole('button', { name: 'Filtreleri temizle' }).click();
  await expect(items).toHaveCount(54);
  await page.getByRole('radio', { name: 'Uygun', exact: true }).check();
  await expect(items.first()).toBeVisible();
  expect(await items.evaluateAll(nodes => nodes.every(node => node.getAttribute('data-status') === 'Uygun'))).toBe(true);
});

test('Tahmini gelirden komisyon ve masraflar düşülür', async ({ page }) => {
  await page.goto(path);
  await page.locator('#price').fill('100');
  await page.locator('#units').fill('10');
  await page.locator('#rate').fill('20');
  await page.locator('#cost').fill('50');
  await expect(page.locator('#net')).toContainText('750,00');
  await page.locator('#rate').fill('101');
  await expect(page.locator('#net')).toContainText('100');
});

test.describe('Betiksiz okuma', () => {
  test.use({ javaScriptEnabled: false });
  test('Platformlar ve hazırlık adımları görünür', async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('[data-platform]:visible')).toHaveCount(54);
    await expect(page.getByRole('checkbox').first()).toBeVisible();
    await expect(page.locator('#filters')).toBeHidden();
  });
});
