import {test, expect} from '@playwright/test'

test('stratejik danışmanlığın muhatabı ve lideri JS olmadan görünür',async({browser})=>{
  const page=await browser.newPage({javaScriptEnabled:false})
  await page.goto('/')
  await expect(page).toHaveTitle(/İsmail Karaca/)
  const main=page.locator('main')
  await expect(main).toContainText('Strateji, sermaye ve kurumsal dönüşüm.')
  await expect(main).toContainText('İsmail Karaca')
  await expect(main).toContainText('Karaca Consultant')
  await expect(main).toContainText(/200.{1,14}2\.?000/)
  await expect(main).toContainText(/ön görüşme/i)
  await expect(page.locator('#iletisim a')).toHaveAttribute('href',/^mailto:/)
  await page.close()
})

test('hizmet bağlantıları, karar ölçütleri ve ön görüşme', async ({page}) => {
  await page.goto('/')
  await expect(page.locator('.service-group')).toHaveCount(4)
  const links = await page.locator('.service-group a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')!))
  expect(new Set(links).size).toBe(10)
  for(const path of links) {
    expect((await page.goto(path))?.ok()).toBe(true)
    const experiences = ['/hizmetler/buyume-stratejisi', '/hizmetler/operasyon-ve-tedarik',
      '/hizmetler/organizasyon-ve-liderlik', '/hizmetler/teknoloji-veri-ve-yapay-zeka']
    const hasExperience = experiences.includes(path)
    await expect(page.locator('dl dd')).toHaveCount(hasExperience ? 6 : 5)
    await expect(page.locator('dl dt').getByText('İlgili mesleki deneyim')).toHaveCount(hasExperience ? 1 : 0)
    await expect(page.locator('dl')).toContainText('İsmail Karaca')
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://karacaismail.com'+path)
    await expect(page.getByLabel('Konu')).toHaveValue(await page.locator('h1').innerText())
  }
})

for (const width of [320,390,1366]) test('danışmanlık sayfalarında yeniden akış '+width, async ({page})=>{
  await page.setViewportSize({width,height:820})
  for(const path of ['/','/hizmetler/teknoloji-veri-ve-yapay-zeka']){
    await page.goto(path)
    await page.evaluate(()=>document.fonts.ready)
    for (const size of [100,200]) {
      await page.evaluate(size=>document.documentElement.style.fontSize=size+'%',size)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
  }
})

test('zorunlu renklerde arşiv klavye odağı görünür',async({page,browserName})=>{
  test.skip(browserName!=='chromium','Zorunlu renk benzetimi Chromium üzerinde')
  await page.emulateMedia({forcedColors:'active'})
  await page.goto('/arsiv')
  await page.keyboard.press('Tab')
  await expect(page.locator('.skip-link')).toHaveCSS('outline-width','2px')
  await expect(page.locator('.skip-link')).toHaveCSS('outline-style','solid')
})

test('ön görüşme taslağı tarayıcıda kalır, değişiklikle eski taslak silinir',async({page})=>{
  await page.setViewportSize({width:320,height:780})
  await page.goto('/hizmetler/buyume-stratejisi')
  const form=page.getByRole('form',{name:'Ön görüşme taslağı'})
  await form.getByRole('button',{name:'Taslağı hazırla'}).click()
  await expect(form.locator('input').first()).toBeFocused()
  await form.getByLabel('Ad soyad').fill('Deneme Kişisi')
  await form.getByLabel('Kurumsal e-posta').fill('test@example.org')
  await form.getByLabel('Şirket').fill('Örnek')
  await form.getByRole('button',{name:'Taslağı hazırla'}).click()
  await expect(form.getByRole('link')).toHaveAttribute('href',/^mailto:/)
  await expect(form.locator('textarea')).toHaveValue(/Örnek/)
  await form.getByLabel('Konu').fill('Yeni konu')
  await expect(form.locator('textarea')).toHaveCount(0)
})
