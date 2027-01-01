import {test,expect} from '@playwright/test'
test('yayın dizini her yönetim konusuna doğrudan ulaşır',async({page,request})=>{
 const xml=await (await request.get('/sitemap.xml')).text()
 const paths=[...xml.matchAll(/<loc>https:\/\/karacaismail.com(.*?)<\/loc>/g)].map(m=>m[1])
 for(const [slug,count] of Object.entries({uzmanliklar:40,sektorler:10,kurumlar:6,yoneticiler:6,perspektifler:20,ornekler:10,yontemler:10,araclar:10,profil:5,deneyim:10})){
   expect(paths.filter(path=>path.startsWith('/'+slug+'/'))).toHaveLength(count)
   await page.goto('/'+slug)
   await expect(page.locator('main h1')).toHaveCount(1)
   await expect(page.locator('.directory a')).toHaveCount(count)
 }
 expect(new Set(paths).size).toEqual(paths.length)
})
test('profil ve hizmetler aynı deneyime bağlanır',async({page})=>{
 await page.goto('/')
 await expect(page.locator('#ekip a[href="/deneyim"]')).toBeVisible()
 await page.goto('/profil/ismail-karaca')
 await expect(page.locator('main a[href^="/deneyim/"]')).toHaveCount(10)
 await page.goto('/hizmetler/teknoloji-veri-ve-yapay-zeka')
 await page.locator('main a[href="/deneyim/hajans"]').click()
 await expect(page.locator('main h1')).toContainText('Hajans')
 await expect(page.locator('main .intro')).toContainText('2019 ile 2023')
 await expect(page.locator('main a[href^="/ornekler/"]')).toHaveCount(0)
 await expect(page.locator('main a[href="/profil/ismail-karaca"]')).toBeVisible()
})
test('hesaplama girdilerle güncellenir ve sıfırlanır',async({page})=>{
 await page.goto('/araclar/buyume-stratejisi')
 await page.locator('astro-island[component-export="Calculator"]:not([ssr])').waitFor()
 const inputs=page.getByRole('spinbutton')
 await inputs.first().fill('500')
 await inputs.nth(1).fill('20')
 await expect(page.locator('output')).toContainText('25')
 await inputs.nth(1).fill('0')
 await expect(page.locator('output')).toContainText('pozitif')
 await page.getByRole('button',{name:'Örneğe dön'}).click()
 await expect(inputs.first()).not.toHaveValue('500')
})
test('hareket durur ve gezinme kullanılabilir',async({page})=>{
 await page.goto('/')
 const pause=page.getByRole('button',{name:'Hareketi durdur'})
 await pause.click()
 await expect(page.getByRole('button',{name:'Hareketi başlat'})).toBeVisible()
 await page.emulateMedia({reducedMotion:'reduce'})
 await expect(page.locator('main h1')).toBeVisible()
 await expect(page.locator('main canvas')).toBeHidden()
})
test('dar ekranda menü klavyeyle açılır, Escape odağı geri verir',async({page})=>{
 await page.setViewportSize({width:320,height:680})
 await page.goto('/araclar/buyume-stratejisi')
 const toggle=page.getByRole('button',{name:'Menü'})
 await toggle.press('Enter',{timeout:3000})
 await expect(page.getByRole('navigation',{name:'Ana menü'})).toBeVisible()
 await page.keyboard.press('Tab')
 await page.keyboard.press('Escape')
 await expect(toggle).toBeFocused()
 await page.evaluate(()=>document.documentElement.style.fontSize='200%')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
test('tam sayı sınırında ondalık yuvarlama bir adet sapmaz',async({page})=>{
 for(const [slug,first,second,expected] of [
   ['buyume-stratejisi','4.2','0.7','6 sipariş'],
   ['operasyon-ve-tedarik','100','1.15','115 adet'],
   ['operasyon-ve-tedarik','100','1.1499','114 adet'],
   ['operasyon-ve-tedarik','100','1.1501','115 adet'],
   ['buyume-stratejisi','4.1999','0.7','6 sipariş'],
   ['fiyat-ve-satis','4.2001','0.7','7 adet']
 ]){
   await page.goto('/araclar/'+slug)
   await page.locator('astro-island[component-export="Calculator"]:not([ssr])').waitFor()
   await page.getByRole('spinbutton').first().fill(first)
   await page.getByRole('spinbutton').last().fill(second)
   await expect(page.locator('output')).toContainText('Sonuç · '+expected)
 }
})
test('hizmetlerin karar kapsamı başlığa yeni bilgi ekler',async({page})=>{
 await page.goto('/')
 const paths=await page.locator('.service-group a').evaluateAll(as=>as.map(a=>a.getAttribute('href')!))
 for(const path of paths){
  await page.goto(path)
  const question=await page.locator('main h2').first().innerText()
  const scope=await page.locator('dd').first().innerText()
  expect(scope.length).toBeGreaterThan(40)
  expect(scope).not.toEqual(question)
 }
})
test('merkezi başlık ölçüsü iki genişlikte de uygulanır',async({page})=>{
 await page.goto('/')
 await page.addStyleTag({content:':root {--cover: 2rem; --hero-tracking: 0em; --title-height: 1.25}'})
 for(const width of [320,1366]){
  await page.setViewportSize({width,height:820})
  const heading=page.locator('h1')
  await expect(heading).toHaveCSS('font-size','32px')
  await expect(heading).toHaveCSS('line-height','40px')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
 }
})
