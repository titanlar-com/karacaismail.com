import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { guideSchema } from '../src/models/GuideSchema';

const path = '/rise/';
const oldPath = '/bireysel-yazilim-rehberi/';

// Beklenen sayılar veriden hesaplanır. Yeni yayın satırı eklenince test değişmez.
type Release = { platform: string; app: string; state: string; href?: string };
const [source] = JSON.parse(readFileSync('src/content/guide.json', 'utf8'));
const { apps, members, releases } = (source.progress ?? { apps: [], members: [], releases: [] }) as {
  apps: { id: string; name: string; web?: string }[]; members: string[]; releases: Release[];
};
const names: string[] = source.platforms.map((item: { name: string }) => item.name);
const inState = (state: string, platform?: string) =>
  releases.filter(item => item.state === state && (!platform || item.platform === platform));
const webApps = apps.filter(app => app.web);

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

test('Sayfa yeni adrestedir ve eski adres oraya yönlenir', async ({ page, request }) => {
  await page.goto(path);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://karacaismail.com/rise/');
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('<loc>https://karacaismail.com/rise/</loc>');
  expect(sitemap).not.toContain('bireysel-yazilim-rehberi');
  const moved = await (await request.get(oldPath)).text();
  expect(moved).toContain('lang="tr"');
  expect(moved).toContain('Rehberin yeni adresini açın');
  await page.goto(oldPath + '#hesap');
  await expect(page).toHaveURL(/\/rise\/#hesap$/);
  await page.goto(oldPath);
  await expect(page).toHaveURL(/\/rise\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('Kapalı satırlar üyelik ve yayın durumunu gösterir', async ({ page }) => {
  await page.goto(path);
  await expect(page.locator('details[open]')).toHaveCount(0);
  const rows = await page.locator('[data-platform]').evaluateAll(nodes => nodes.map(node => ({
    name: node.getAttribute('data-platform')!,
    text: node.querySelector<HTMLElement>('.membership')!.innerText.replace(/\s+/g, ' ').trim(),
  })));
  expect(rows.map(row => row.name).sort()).toEqual([...names].sort());
  for (const { name, text } of rows) {
    const review = inState('incelemede', name).length;
    const trial = inState('iç denemede', name).length;
    expect(text, name).toBe(members.includes(name)
      ? `Üye oldu ${inState('yayında', name).length}/${apps.length} yayında${review ? ` · ${review} incelemede` : ''}${trial ? ` · ${trial} iç denemede` : ''}`
      : 'Üye değil');
  }
});

test('Yayındaki uygulamalar açılır listede yeni sekme bağlantısıdır', async ({ page }) => {
  await page.goto(path);
  await expect(page.locator('summary :is(a, button, input, summary)')).toHaveCount(0);
  for (const name of names) {
    const list = page.locator(`[data-platform="${name}"] .apps`);
    const live = inState('yayında', name);
    await expect(list).toHaveCount(live.length ? 1 : 0);
    if (!live.length) continue;
    await expect(list.locator('a').first()).toBeHidden();
    await list.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(list.getByRole('link', { name: /yeni sekmede açılır/ })).toHaveCount(live.length);
    for (const item of live) {
      const link = list.locator(`a[href="${item.href}"]`);
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', /noopener/);
      await expect(link).toContainText(apps.find(app => app.id === item.app)!.name);
    }
  }
});

test('Üst özet veriden hesaplanır ve web oyunlarını listeler', async ({ page }) => {
  await page.goto(path);
  const summary = page.getByRole('region', { name: 'Yayın durumu' });
  await expect(summary).toContainText(`${members.length}/${names.length} platforma üye olundu`);
  await expect(summary).toContainText(`${webApps.length}/${apps.length} oyun web sitemizde yayında`);
  await expect(summary).toContainText(`${inState('yayında').length} mağaza yayını`);
  await expect(summary).toContainText(`${inState('incelemede').length} mağaza incelemesi sürüyor`);
  await expect(summary).toContainText(/\d{1,2} \p{L}+ \d{4} \p{L}+ günü/u);
  await summary.locator('summary').click();
  const links = summary.getByRole('link', { name: /yeni sekmede açılır/ });
  await expect(links).toHaveCount(webApps.length);
  expect(await links.evaluateAll(nodes => nodes.map(node => node.getAttribute('href')))).toEqual(webApps.map(app => app.web));
});

test('Üyelik ve yayın süzgeci diğer süzgeçlerle birlikte çalışır', async ({ page }) => {
  await page.goto(path);
  const items = page.locator('[data-platform]:visible');
  const shown = () => items.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-platform')!).sort());
  const group = page.getByRole('group', { name: 'Üyelik ve yayın' });
  const distinct = (state: string) => [...new Set(inState(state).map(item => item.platform))].sort();
  await group.getByRole('radio', { name: 'Üye oldu' }).check();
  expect(await shown()).toEqual([...members].sort());
  await group.getByRole('radio', { name: 'Üye değil' }).check();
  await expect(items).toHaveCount(names.length - members.length);
  await group.getByRole('radio', { name: 'Yayında' }).check();
  expect(await shown()).toEqual(distinct('yayında'));
  await group.getByRole('radio', { name: 'İncelemede' }).check();
  expect(await shown()).toEqual(distinct('incelemede'));
  await page.getByRole('group', { name: 'Uygunluk' }).getByRole('radio', { name: 'Koşullu' }).check();
  const both = source.platforms.filter((item: { name: string; status: string }) =>
    item.status === 'Koşullu' && distinct('incelemede').includes(item.name));
  await expect(items).toHaveCount(both.length);
  await page.getByRole('button', { name: 'Filtreleri temizle' }).click();
  await expect(items).toHaveCount(names.length);
});

test('Adresteki platform açılır ve süzgeç onu gizlemez', async ({ page }) => {
  await page.goto(path);
  await page.getByRole('radio', { name: 'İncelemede' }).check();
  await page.locator('.paths a').nth(1).click();
  await expect(page.locator('[data-platform="Itch.io"] details').first()).toHaveAttribute('open', '');
});

test('Açık listeler 320 pikselde taşmaz', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(path);
  await page.locator('details').evaluateAll(nodes => nodes.forEach(node => (node as HTMLDetailsElement).open = true));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('Hatalı yayın verisi şemadan geçmez', () => {
  const check = (change: (progress: any) => void) => {
    const copy = structuredClone(source);
    change(copy.progress);
    return guideSchema.safeParse(copy).success;
  };
  const live = { platform: 'Gumroad', app: 'pota', state: 'yayında', href: 'https://example.com/pota' };
  expect(check(() => {})).toBe(true);
  expect(check(data => data.releases.push(live))).toBe(true);
  expect(check(data => data.releases.push({ ...live, app: 'bilinmeyen' }))).toBe(false);
  expect(check(data => data.releases.push({ ...live, platform: 'Bilinmeyen' }))).toBe(false);
  expect(check(data => data.releases.push({ ...live, platform: 'Steam' }))).toBe(false);
  expect(check(data => data.releases.push({ ...live, href: undefined }))).toBe(false);
  expect(check(data => data.releases.push({ ...live, state: 'incelemede' }))).toBe(false);
  expect(check(data => data.releases.push(live, live))).toBe(false);
  expect(check(data => data.members.push('Bilinmeyen'))).toBe(false);
});

test('İç denemedeki platformlar süzülür', async ({ page }) => {
  await page.goto(path);
  await page.getByRole('radio', { name: 'İç denemede' }).check();
  const expected = names.filter(name => inState('iç denemede', name).length);
  expect(expected.length).toBeGreaterThan(0);
  await expect(page.locator('[data-platform]:visible')).toHaveCount(expected.length);
});
