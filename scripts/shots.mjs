import { chromium } from 'playwright'

const URL = process.env.LEDGER_URL || 'https://ledger.saiff.cyou/'

const L = {
  en: {
    biz: 'Your business',
    cli: 'Client',
    bizValue: 'Hana Adel — product design',
    cliValue: 'Northwind Studio',
    desc: (i) => `Description ${i}`,
    qty: (i) => `Qty ${i}`,
    rate: (i) => `Rate ${i}`,
    add: /Add line/,
    tax: 'Tax %',
    notes: 'Notes',
    item1: 'Landing page design',
    item2: 'Design system audit — pricing-v2.pdf',
    notesValue: 'Half up front, half on delivery. Prices in EGP.'
  },
  ar: {
    biz: 'اسمك أو شركتك',
    cli: 'العميل',
    bizValue: 'هنا عادل — تصميم منتجات',
    cliValue: 'نورث ويند ستوديو',
    desc: (i) => `الوصف ${i}`,
    qty: (i) => `الكمية ${i}`,
    rate: (i) => `السعر ${i}`,
    add: /أضف بند/,
    tax: 'نسبة الضريبة',
    notes: 'ملاحظات',
    item1: 'تصميم صفحة هبوط',
    item2: 'مراجعة نظام التصميم — pricing-v2.pdf',
    notesValue: 'نص المبلغ قبل التسليم والنص بعده. الأسعار بالجنيه. الموعد النهائي 12 يناير.'
  }
}

const variants = [
  { name: 'desktop-en', w: 1440, h: 960, scale: 2, lang: 'en' },
  { name: 'desktop-ar', w: 1440, h: 960, scale: 2, lang: 'ar' },
  { name: 'mobile-en', w: 390, h: 844, scale: 3, lang: 'en' },
  { name: 'mobile-ar', w: 390, h: 844, scale: 3, lang: 'ar' }
]

const browser = await chromium.launch()

const only = process.argv.slice(2)
for (const v of variants) {
  if (only.length && !only.includes(v.name)) continue
  const l = L[v.lang]
  let ok = false
  for (let attempt = 0; attempt < 4 && !ok; attempt++) {
    const ctx = await browser.newContext({
      viewport: { width: v.w, height: v.h },
      deviceScaleFactor: v.scale,
      isMobile: v.w < 500,
      hasTouch: v.w < 500
    })
    const page = await ctx.newPage()
    const bad = []
    page.on('response', (r) => {
      if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`)
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e)))

    try {
      await page.goto(URL, { waitUntil: 'networkidle', timeout: 45000 })
      await page.evaluate(() => document.fonts.ready)
      if (v.lang === 'ar') {
        await page.getByRole('button', { name: 'التبديل للعربية' }).click({ timeout: 5000 })
        await page.waitForTimeout(400)
      }
      await page.getByLabel(l.biz).fill(l.bizValue)
      await page.getByLabel(l.cli).fill(l.cliValue)
      await page.getByLabel(l.desc(1)).fill(l.item1)
      await page.getByLabel(l.qty(1)).fill('2')
      await page.getByLabel(l.rate(1)).fill('1200')
      await page.getByRole('button', { name: l.add }).click()
      await page.getByLabel(l.desc(2)).fill(l.item2)
      await page.getByLabel(l.qty(2)).fill('1')
      await page.getByLabel(l.rate(2)).fill('350.50')
      await page.getByLabel(l.tax).fill('14')
      await page.getByLabel(l.notes).fill(l.notesValue)
      await page.waitForTimeout(700)

      const styled = await page.evaluate(() => {
        const fam = getComputedStyle(document.body).fontFamily
        const sheet = document.querySelector('.sheet')
        return document.styleSheets.length > 0 && (fam.includes('Bricolage') || fam.includes('Plex Sans Arabic')) && !!sheet
      })
      const total = await page.evaluate(() => document.querySelectorAll('.sheet .num')[0]?.textContent ?? '')
      if (bad.length === 0 && styled && errors.length === 0) {
        await page.screenshot({ path: `/downloads/ledger-${v.name}.png`, fullPage: v.w < 500 })
        console.log(v.name, 'ok attempt', attempt + 1)
        ok = true
      } else {
        console.log(v.name, 'retry', attempt + 1, 'bad:', bad.slice(0, 4).join(' | '), 'styled:', styled, 'errors:', errors.slice(0, 2).join(' | '))
        await page.waitForTimeout(2500)
      }
      if (ok && v.name === 'desktop-en') {
        await page.emulateMedia({ media: 'print' })
        await page.pdf({ path: '/downloads/ledger-print-a4.pdf', preferCSSPageSize: true, printBackground: true })
        await page.emulateMedia({ media: 'screen' })
        console.log('print pdf written')
      }
      if (ok && v.name === 'desktop-ar') {
        // dark mode check on the same layout
        await page.getByRole('button', { name: 'الوضع' }).click({ timeout: 4000 }).catch(() => {})
        await page.waitForTimeout(500)
        await page.screenshot({ path: '/downloads/ledger-dark-ar.png' })
        console.log('dark shot written')
      }
    } catch (e) {
      console.log(v.name, 'error attempt', attempt + 1, String(e).slice(0, 200))
      await page.waitForTimeout(2500)
    }
    await ctx.close()
  }
}

await browser.close()
