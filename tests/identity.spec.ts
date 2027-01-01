import {test, expect, type APIRequestContext} from '@playwright/test'

const JOB_TITLE='Yönetici, danışman ve kurucu'
const SENTENCE='B2B e-ticaret, SaaS ve dijital dönüşüm alanlarında çalışıyorum.'
const CONSULTING='Strateji, sermaye ve kurumsal dönüşüm.'
const lower=(value:string)=>value.toLocaleLowerCase('tr')

/** Sayfa başındaki başlık ve açıklama alanlarını ham HTML'den okur. */
async function head(request:APIRequestContext,path:string){
 const html=await (await request.get(path)).text()
 const pick=(pattern:RegExp)=>(html.match(pattern)?.[1]??'').replaceAll('&#39;','’').replaceAll('&amp;','&')
 return {
  title:pick(/<title>(.*?)<\/title>/s),
  description:pick(/<meta name="description" content="(.*?)"/s),
  ogTitle:pick(/<meta property="og:title" content="(.*?)"/s),
  ogDescription:pick(/<meta property="og:description" content="(.*?)"/s),
 }
}
const SAME_AS=['https://github.com/karacaismail','https://www.linkedin.com/in/karacaismailofficial/','https://www.behance.net/karacaismail']
const GROUPS:Record<string,string[]>={
 'Yönetim deneyimi':['Türksab Grup','Chief Philosophy Officer','CronBI','CEO','istoc.com','CTO','thoptan.com','Genel Koordinatör','Titanlar.com','Kurucusu ve sahibi'],
 'Danışmanlık':['Karaca Consultant A.Ş.'],
 'Mentörlük ve yatırım':['AtonotA','corecore','idpass','Aralık 2025’ten beri'],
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
 for(const name of ['Türksab Grup','Karaca Consultant A.Ş.','AtonotA']) await expect(page.locator('#kimlik')).toContainText(name)
 await page.close()
})

for(const width of [320,360,390]) test('ana sayfa '+width+' pikselde yatay taşmaz',async({page})=>{
 await page.setViewportSize({width,height:780})
 await page.goto('/')
 await page.evaluate(()=>document.fonts.ready)
 for(const size of [100,200]){
  await page.evaluate(size=>document.documentElement.style.fontSize=size+'%',size)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  const wide=await page.locator('.hero-copy *, #kimlik *, #hizmetler *').evaluateAll((nodes,width)=>nodes.filter(node=>node.getBoundingClientRect().right>width+1).length,width)
  expect(wide).toBe(0)
 }
 await page.evaluate(()=>document.documentElement.style.fontSize='')
 const small=await page.locator('.hero-copy *, #kimlik *, #hizmetler *').evaluateAll(nodes=>nodes.filter(node=>node.textContent?.trim()&&parseFloat(getComputedStyle(node).fontSize)<15.99).length)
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
 await expect(items).toHaveCount(10)
 await expect(items.first()).toContainText('Titanlar.com')
 await items.first().click()
 const main=page.locator('main')
 await expect(main.locator('.intro')).toContainText('2023')
 await expect(main.locator('.intro')).toContainText('kurucusu ve sahibi')
 for(const word of ['gençlere','işletmelere','mentörlük','danışmanlık']) await expect(main.locator('article')).toContainText(word)
})

for(const [slug,role,service] of [
 ['turksab-group','Chief Philosophy Officer (CPO)','buyume-stratejisi'],
 ['cronbi','CEO','organizasyon-ve-liderlik'],
 ['istoc-com','CTO','teknoloji-veri-ve-yapay-zeka'],
 ['thoptan-com','Genel Koordinatör','teknoloji-veri-ve-yapay-zeka'],
]) test(slug+' görevi ve hizmet bağlantısı',async({page})=>{
 await page.goto('/hizmetler/'+service)
 await page.locator('dl a[href="/deneyim/'+slug+'"]').click()
 const intro=page.locator('main .intro')
 for(const term of ['16 Temmuz 2025 Çarşamba günü','1 Ocak 2027 Cuma günü',role]) await expect(intro).toContainText(term)
 await expect(intro).not.toContainText('sürüyor')
 if(slug.endsWith('-com')) await expect(page.locator('article')).toContainText('yazılımının geliştirilmesini yönetti')
})

test('Hajans dönemi 2019 ile başlar ve çatı şirketi yazar',async({page})=>{
 await page.goto('/deneyim/hajans')
 const intro=page.locator('main .intro')
 await expect(intro).toContainText('2019 ile 2023')
 await expect(intro).toContainText('HTH Group')
 await expect(intro).toContainText('çatı şirket')
 await expect(page.locator('article')).toContainText('Hajans’ın 2021 mali yılındaki yıllık cirosu 4,2 milyon avroydu.')
 await expect(page.locator('article')).toContainText('EBITDA marjı %34’tü.')
})

test('profil sayfası güncel görevleri ve ürünleri yansıtır',async({page})=>{
 await page.goto('/profil/ismail-karaca')
 const main=page.locator('main')
 for(const name of ['Türksab Grup','Chief Philosophy Officer','CronBI','istoc.com','thoptan.com','Titanlar','Karaca Consultant A.Ş.','AtonotA','corecore','idpass','mentör ve yatırımcı']) await expect(main).toContainText(name)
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
  expect(text,path).not.toMatch(/Türks\/AB|Turksab Group|Türksa\/AB|sahibi ve kurucusuyum/)
  expect(html,path).not.toMatch(/href="https?:\/\/(www\.)?(titanlar|cronbi)\.com/i)
 }
})

test('AtonotA ve İsmail Karaca’nın yatırımları ayrılır',async({page})=>{
 for(const path of ['/','/profil/ismail-karaca']){
  await page.goto(path)
  const management=page.locator('#kimlik .trio > section').first()
  await expect(management).toContainText('16 Temmuz 2025 Çarşamba günü')
  await expect(management).toContainText('1 Ocak 2027 Cuma günü')
  const products=page.locator('#kimlik .trio > section').nth(2)
  await expect(products).toContainText('Aralık 2025’ten beri AtonotA’da mentör ve yatırımcıyım.')
  await expect(products).toContainText('AtonotA, corecore ve idpass’in yatırımcısıdır.')
  await expect(products).not.toContainText(/sahibi|kurucu/i)
  await expect(products).not.toContainText(/çatı şirket|sermaye|hazır|geliştirme aşamasında|yakında/i)
 }
})

test('Türksab Grup görevleri sahiplik iddiası taşımaz',async({page})=>{
 await page.goto('/')
 const management=page.locator('#kimlik .trio > section').first()
 expect((await management.locator('li').filter({hasNotText:'Titanlar.com'}).allTextContents()).join(' ')).not.toMatch(/ortak|hissedar|kurucu|girişimim|sahibi/i)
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

test('Türksab Grup deneyim sayfası strateji ve karar sorumluluğunu belirtir',async({page})=>{
 await page.goto('/deneyim/turksab-group')
 const main=page.locator('main')
 await expect(main).toContainText('Chief Philosophy Officer')
 await expect(main.locator('article')).toContainText('üst düzey strateji ve karar')
 // 'karar sahibi' genel bir yönetim sözüdür, mülkiyet iddiası değildir
 await expect(main.locator('article')).not.toContainText(/ortak|hissedar|kurucu|girişimim|sahibi ve|sahibiyim/i)
})

test('ana sayfanın başlığı ve açıklaması kimliği taşır, yalnız danışmanlığı anlatmaz',async({request})=>{
 const meta=await head(request,'/')
 for(const value of Object.values(meta)){
  expect(lower(value)).toContain(lower(JOB_TITLE))
  expect(lower(value)).not.toContain('stratejik yönetim danışmanlığı')
  expect(value).not.toMatch(/[;—–]/)
 }
 expect(meta.title).toContain('İsmail Karaca')
 expect(meta.ogTitle).toBe(meta.title)
 expect(meta.ogDescription).toBe(meta.description)
 expect(lower(meta.description)).not.toContain('danışmanlık sunar')
})

test('hizmet sayfasının ve alt sayfaların başlığı değişmez',async({request})=>{
 expect(await head(request,'/hizmetler/buyume-stratejisi')).toMatchObject({title:'Büyüme stratejisi | İsmail Karaca',description:'Hangi pazara önce yatırım yapmalıyız?'})
 expect((await head(request,'/deneyim')).title).toBe('Mesleki deneyim | İsmail Karaca')
 const profile=await head(request,'/profil/ismail-karaca')
 expect(profile.title).toBe('İsmail Karaca | İsmail Karaca')
 expect(profile.description).toContain('Ajans kuruculuğuyla başlayan')
})

test('ana sayfada tek ana başlık vardır ve kimliği taşır',async({page})=>{
 await page.goto('/')
 await expect(page.locator('h1')).toHaveCount(1)
 await expect(page.locator('h1')).toHaveText(JOB_TITLE+'.')
})

for(const [width,height] of [[320,700],[1366,800]]) test('kapak '+width+' pikselde kimliği ve işleri kaydırmadan gösterir',async({page})=>{
 await page.setViewportSize({width,height})
 await page.goto('/')
 await page.evaluate(()=>document.fonts.ready)
 const cover=page.locator('.cover')
 const names=Object.keys(GROUPS)
 const parts=[cover.locator('h1'),cover.getByText(SENTENCE),...names.map(name=>cover.getByRole('link',{name}))]
 for(const part of parts){
  await expect(part).toBeVisible()
  const box=(await part.boundingBox())!
  expect(box.y).toBeGreaterThanOrEqual(0)
  expect(box.y+box.height).toBeLessThanOrEqual(height)
  expect(box.x+box.width).toBeLessThanOrEqual(width)
 }
 expect(await page.evaluate(()=>scrollY)).toBe(0)
 const sizes=await cover.locator('.jobs a').evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).fontSize+' '+Math.round(node.getBoundingClientRect().width)))
 expect(sizes).toHaveLength(3)
 expect(new Set(sizes).size).toBe(1)
})

test('kimlik başlığı ve cümlesi ana sayfada yinelenmez',async({page})=>{
 await page.goto('/')
 const text=lower(await page.locator('main').innerText())
 expect(text.split(lower(SENTENCE)).length-1).toBe(1)
 const identity=page.locator('#kimlik')
 await expect(identity).not.toContainText(SENTENCE)
 const heading=await identity.locator('h2').innerText()
 expect(lower(heading)).not.toContain(lower(JOB_TITLE))
 expect(lower(heading).split(/[^\p{L}\d]+/u).filter(word=>/^\d+$/.test(word)||['bir','iki','üç','dört','beş','altı'].includes(word))).toEqual([])
 expect(await page.locator('h1, h2').evaluateAll((nodes,title)=>nodes.filter(node=>node.textContent?.includes(title)).length,JOB_TITLE)).toBe(1)
})

test('kapaktaki iş bağlantıları ilgili sütuna götürür',async({page})=>{
 await page.goto('/')
 const names=Object.keys(GROUPS)
 for(const [i,name] of names.entries()){
  const link=page.locator('.cover').getByRole('link',{name})
  const target=(await link.getAttribute('href'))!
  expect(target).toMatch(/^#/)
  await expect(page.locator(target)).toContainText(name)
  await expect(page.locator('#kimlik .trio > section').nth(i).locator(target)).toHaveCount(1)
 }
 await page.locator('.cover').getByRole('link',{name:names[1]}).click()
 await expect(page.locator('#kimlik .trio > section').nth(1).locator('h3')).toBeInViewport()
})

test('kapaktaki iş bağlantısında klavye odağı çevreyi sarmadan görünür',async({page})=>{
 await page.goto('/')
 const link=page.locator('.cover .jobs a').first()
 await page.keyboard.press('Tab')
 await link.focus()
 const style=await link.evaluate(node=>{const s=getComputedStyle(node);return {outline:s.outlineStyle,shadow:s.boxShadow}})
 expect(style.outline).toBe('none')
 expect(style.shadow).toMatch(/0px -3px 0px 0px/)
})

test('danışmanlık başlığı, şirket adı ve ön görüşme yolu ana sayfada kalır',async({page})=>{
 await page.goto('/')
 const services=page.locator('#hizmetler')
 await expect(services.locator('h2')).toHaveText(CONSULTING)
 await expect(services.locator('.label').first()).toHaveText('Karaca Consultant A.Ş.')
 await expect(services.locator('.service-group')).toHaveCount(4)
 await expect(page.locator('#primary a[href="/#hizmetler"]')).toHaveCount(1)
 await expect(page.locator('header a[href="#iletisim"]').first()).toContainText('Ön görüşme')
 await expect(page.locator('#iletisim h2')).toBeVisible()
})

test('profil sayfasındaki kimlik bölümü başlığını ve cümlesini korur',async({page})=>{
 await page.goto('/profil/ismail-karaca')
 await expect(page.locator('h1')).toHaveCount(1)
 await expect(page.locator('#kimlik h2')).toHaveText(JOB_TITLE+'.')
 await expect(page.locator('#kimlik .intro')).toHaveText(SENTENCE)
 await expect(page.locator('#kimlik h3 .label')).toHaveText(['01','02','03'])
})
