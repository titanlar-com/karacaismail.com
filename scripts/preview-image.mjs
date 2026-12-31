import { chromium } from '@playwright/test'
import { readFile } from 'node:fs/promises'
const { main } = JSON.parse(await readFile('src/content/advisory.json', 'utf8'))
const profile = [JSON.parse(await readFile('src/content/profile.json', 'utf8'))].flat()[0]
const font = await readFile('node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2', 'base64')
const extended = await readFile('node_modules/@fontsource-variable/outfit/files/outfit-latin-ext-wght-normal.woff2','base64')
const browser = await chromium.launch()
try {
  const page = await browser.newPage({viewport:{width:1200,height:630}})
  await page.setContent(`<style>
  @font-face{font-family:Outfit;src:url(data:font/woff2;base64,${font});font-weight:100 900}
  @font-face{font-family:Outfit;src:url(data:font/woff2;base64,${extended});font-weight:100 900;unicode-range:U+0100-024F}
  body{margin:78px;background:#0c3030;color:#faf9f5;font:500 42px Outfit}
  h1{font:600 104px/1.05 Outfit;letter-spacing:-.03em;margin:44px 0}
  footer{color:#89dec8}
  </style><header></header><h1></h1><footer></footer>`)
  await page.evaluate(async data=>{
    document.querySelector('header').textContent=data.name
    document.querySelector('h1').textContent=data.jobTitle+'.'
    document.querySelector('footer').textContent=data.identity.text
    await document.fonts.ready
  },{...main,jobTitle:profile.jobTitle})
  await page.screenshot({path:'public/og.png'})
} finally { await browser.close() }
