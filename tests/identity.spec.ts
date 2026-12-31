import {test, expect, type APIRequestContext} from '@playwright/test'

const JOB_TITLE='Yönetici, danışman ve kurucu'
const SAME_AS=['https://github.com/karacaismail','https://www.linkedin.com/in/karacaismailofficial/','https://www.behance.net/karacaismail']
const GROUPS:Record<string,string[]>={
 'Yönetim ve güncel çalışmalar':['Turksab Group','Chief Philosophy Officer','CronBI','CEO','istoc.com','CTO','thoptan.com','Genel koordinatör','Titanlar','Eğitmen ve danışman'],
 'Danışmanlık':['Karaca Consultant A.Ş.'],
 'Ürünlerim':['AtonotA','corecore','idpass','sahibi ve kurucusu'],
}

async function pages(request:APIRequestContext){
 const xml=await (await request.get('/sitemap.xml')).text()
 const paths=[...xml.matchAll(/<loc>https:\/\/karacaismail.com(.*?)<\/loc>/g)].map(m=>m[1]||'/')
 return [...new Set([...paths,'/arsiv'])]
}

test('ana sayfa üç işi adlarıyla ve eşit ağırlıkta gösterir',async({page})=>{
 await page.setViewportSize({width:1366,height:900})
 await page.goto('/')
 const identity=page.locator('#kimlik')
 await expect(identity.locator('h2')).toHaveText(JOB_TITLE+'.')
 await expect(identity).toContainText('B2B e-ticaret, SaaS ve dijital dönüşüm alanlarında çalışıyorum.')
 const groups=identity.locator('.trio > section')
 await expect(groups).toHaveCount(3)
 for(const [i,[title,names]] of Object.entries(GROUPS).entries()){
  await expect(groups.nth(i).locator('h3')).toContainText(title)
  for(const name of names) await expect(groups.nth(i).getByText(name,{exact:false}).first()).toBeVisible()
 }
 const boxes=await groups.evaluateAll(nodes=>nodes.map(node=>{
  const box=node.getBoundingClientRect()
  return {top:Math.round(box.top),width:Math.round(box.width),size:getComputedStyle(node.querySelector('h3')!).fontSize}
 }))
 expect(new Set(boxes.map(box=>box.top)).size).toBe(1)
 expect(new Set(boxes.map(box=>box.width)).size).toBe(1)
 expect(new Set(boxes.map(box=>box.size)).size).toBe(1)
 await expect(page.locator('main')).toContainText('Karaca Consultant A.Ş.')
 await expect(page.locator('.service-group')).toHaveCount(4)
})

test('üç iş JS olmadan da okunur',async({browser})=>{
 const page=await browser.newPage({javaScriptEnabled:false})
 await page.goto('/')
 for(const name of ['Turksab Group','Karaca Consultant A.Ş.','AtonotA']) await expect(page.locator('#kimlik')).toContainText(name)
 await page.close()
})

for(const width of [320,360,390]) test('ana sayfa '+width+' pikselde yatay taşmaz',async({page})=>{
 await page.setViewportSize({width,height:780})
 await page.goto('/')
 await page.evaluate(()=>document.fonts.ready)
 for(const size of [100,200]){
  await page.evaluate(size=>document.documentElement.style.fontSize=size+'%',size)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  const wide=await page.locator('#kimlik *').evaluateAll((nodes,width)=>nodes.filter(node=>node.getBoundingClientRect().right>width+1).length,width)
  expect(wide).toBe(0)
 }
 await page.evaluate(()=>document.documentElement.style.fontSize='')
 const small=await page.locator('#kimlik *').evaluateAll(nodes=>nodes.filter(node=>node.textContent?.trim()&&parseFloat(getComputedStyle(node).fontSize)<15.99).length)
 expect(small).toBe(0)
})

test('kimlik bölümündeki bağlantıda klavye odağı çevreyi sarmadan görünür',async({page})=>{
 await page.goto('/')
 const link=page.locator('#kimlik a').first()
 await page.keyboard.press('Tab')
 await link.focus()
 await expect(page.locator('html')).toHaveAttribute('data-klavye','')
 const style=await link.evaluate(node=>{const s=getComputedStyle(node);return {outline:s.outlineStyle,shadow:s.boxShadow}})
 expect(style.outline).toBe('none')
 expect(style.shadow).toContain('inset')
 expect(style.shadow).toMatch(/0px -3px 0px 0px/)
})

test('deneyim sayfası güncel görevleri başta gösterir',async({page})=>{
 await page.goto('/deneyim')
 const items=page.locator('.directory a')
 await expect(items).toHaveCount(7)
 await expect(items.nth(0)).toContainText('Turksab Group')
 await expect(items.nth(1)).toContainText('Titanlar')
 await expect(page.locator('main .intro')).not.toContainText('2010 ile 2023')
 await items.nth(0).click()
 const main=page.locator('main')
 await expect(main.locator('.intro')).toContainText('16 Temmuz 2025')
 await expect(main.locator('.intro')).toContainText('Chief Philosophy Officer')
 await expect(main.locator('.intro')).toContainText('sürüyor')
 for(const name of ['CronBI','istoc.com','thoptan.com']) await expect(main.locator('article')).toContainText(name)
 await page.goto('/deneyim/titanlar')
 await expect(main.locator('.intro')).toContainText('2023')
 await expect(main.locator('.intro')).toContainText('sürüyor')
 await expect(main.locator('.intro')).toContainText(/eğitmen ve danışman/i)
})

test('Hajans dönemi 2019 ile başlar ve çatı şirketi yazar',async({page})=>{
 await page.goto('/deneyim/hajans')
 const intro=page.locator('main .intro')
 await expect(intro).toContainText('2019 ile 2023')
 await expect(intro).toContainText('HTH Group')
 await expect(intro).toContainText('çatı şirket')
})

test('profil sayfası güncel görevleri ve ürünleri yansıtır',async({page})=>{
 await page.goto('/profil/ismail-karaca')
 const main=page.locator('main')
 for(const name of ['Turksab Group','Chief Philosophy Officer','CronBI','istoc.com','thoptan.com','Titanlar','Karaca Consultant A.Ş.','AtonotA','corecore','idpass','sahibi ve kurucusu']) await expect(main).toContainText(name)
 await expect(main.locator('a[href="/deneyim/turksab-group"]')).toBeVisible()
 await expect(main.locator('a[href="/deneyim/titanlar"]')).toBeVisible()
})

test('arama motoru kimlik kaydı yeni kimliği ve yalnız kişisel profilleri taşır',async({request})=>{
 const html=await (await request.get('/')).text()
 const record=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1])
 expect(record['@type']).toBe('Person')
 expect(record.name).toBe('İsmail Karaca')
 expect(record.jobTitle).toBe(JOB_TITLE)
 expect(record.sameAs).toEqual(SAME_AS)
 expect(JSON.stringify(record)).not.toContain('titanlar')
})

test('sitede eski tarih, yasak ifade ve hazır olmayan site bağlantısı kalmaz',async({request})=>{
 test.slow()
 const paths=await pages(request)
 expect(paths.length).toBeGreaterThan(100)
 for(const path of paths){
  const html=await (await request.get(path)).text()
  const text=html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g,' ').replace(/<[^>]+>/g,' ')
  expect(text,path).not.toContain('2020 ile 2023')
  expect(text,path).not.toContain('2010 ile 2023')
  expect(text.toLocaleLowerCase('tr'),path).not.toContain('fikir babası')
  expect(text,path).not.toMatch(/Frappe|ERPNext|Keycloak|CronHR/i)
  // CPO yalnız satın alma yöneticileri sayfasının başlığında geçer, kişinin unvanında geçmez
  expect(text.replaceAll('COO ve CPO',''),path).not.toMatch(/\bCPO\b/)
  expect(text,path).not.toMatch(/Türks\/AB|Türksab|Türksa\/AB/)
  // Yalnız görev bitiş iddiasını arar. Altbilgideki telif yılı derleme yılına göre değişir, o yüzden çıplak yıl aranmaz.
  expect(text,path).not.toMatch(/1 Ocak 2027|20\d\d\s*(-|–|ile)\s*2027|2027(’|')?(ye|e) kadar/)
  expect(html,path).not.toMatch(/href="https?:\/\/(www\.)?(titanlar|cronbi)\.com/i)
 }
})

test('ürünler yalnız adıyla yazılır, açıklama ve durum iddiası taşımaz',async({page})=>{
 for(const path of ['/','/profil/ismail-karaca']){
  await page.goto(path)
  const products=page.locator('#kimlik .trio > section').nth(2)
  await expect(products.locator('li')).toHaveText(['AtonotA','corecore','idpass'])
  await expect(products).not.toContainText(/çatı şirket|sermaye|hazır|geliştirme aşamasında|yakında/i)
 }
})

test('Turksab Group görevleri sahiplik iddiası taşımaz',async({page})=>{
 await page.goto('/')
 const management=page.locator('#kimlik .trio > section').first()
 await expect(management).not.toContainText(/ortak|hissedar|kurucu|girişimim|sahibi/i)
 await page.goto('/deneyim')
 await expect(page.locator('main')).not.toContainText(/Karaca’nın kurduğu/)
})

test('profil sayfasındaki kimlik bölümü kendine bağlanmaz ve 320 pikselde taşmaz',async({page})=>{
 await page.setViewportSize({width:320,height:700})
 await page.goto('/profil/ismail-karaca')
 await expect(page.locator('#kimlik a[href="/profil/ismail-karaca"]')).toHaveCount(0)
 await expect(page.locator('#kimlik .trio > section')).toHaveCount(3)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
})

test('ekip etiketi tek kimlik kaynağını kullanır',async({page})=>{
 await page.goto('/')
 await expect(page.locator('#ekip .label').first()).toHaveText(JOB_TITLE)
 await expect(page.locator('main')).not.toContainText('Stratejik yönetim danışmanı')
})

test('Turksab Group deneyim sayfası sahiplik iddiası ve bitiş tarihi taşımaz',async({page})=>{
 await page.goto('/deneyim/turksab-group')
 const main=page.locator('main')
 await expect(main).toContainText('Chief Philosophy Officer')
 await expect(main).toContainText('Görev sürüyor')
 // 'karar sahibi' genel bir yönetim sözüdür, mülkiyet iddiası değildir
 await expect(main).not.toContainText(/ortak|hissedar|kurucu|girişimim|sahibi ve|sahibiyim/i)
})
