// Counts what a person can read and tap on the photo pricing tool at phone size:
// on the first screen, on the whole page as it arrives, and with every fold open.
// Run from the repository root: node research/charge/first-screens/measure.mjs
import { createRequire } from 'node:module';
const require = createRequire('/Users/derekbredensteiner/Developer/bomcad/web/app/');
const { chromium } = require('playwright');
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, colorScheme: 'dark' });
await page.goto(new URL('../../../site/charge/family-photos/index.html', import.meta.url).href);
await page.waitForTimeout(400);
const out = await page.evaluate(() => {
  const vh = innerHeight;
  const seen = el => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true, contentVisibilityAuto: true }) && el.getBoundingClientRect().width > 0;
  const onFirst = el => { const r = el.getBoundingClientRect(); return r.top < vh && r.bottom > 0; };
  const sel = 'input,select,button,summary,a[href],textarea';
  const label = e => e.tagName.toLowerCase() + ':' + (e.id || e.getAttribute('aria-label') || e.textContent.trim().slice(0, 24));
  const controls = () => [...document.querySelectorAll(sel)].filter(seen);
  const words = first => { let n = 0; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let t = w.nextNode(); t; t = w.nextNode()) { const p = t.parentElement; if (!p || /^(SCRIPT|STYLE|OPTION)$/.test(p.tagName) || !seen(p)) continue; const txt = t.textContent.trim(); if (!txt) continue; if (first) { const r = document.createRange(); r.selectNodeContents(t); const b = r.getBoundingClientRect(); if (!(b.top < vh && b.bottom > 0 && b.height > 0)) continue; } n += txt.split(/\s+/).length; } return n; };
  const shownValues = () => [...document.querySelectorAll('select,input')].filter(e => seen(e) && onFirst(e)).map(e => e.tagName === 'SELECT' ? e.selectedOptions[0].textContent.trim() : e.value).filter(Boolean);
  const a = { firstControls: controls().filter(onFirst).map(label), firstWords: words(true), firstValues: shownValues(), firstValueWords: shownValues().join(' ').split(/\s+/).length, pageControls: controls().length, pageWords: words(false), screens: Math.round(document.documentElement.scrollHeight / vh * 10) / 10,
    priceTop: Math.round(document.getElementById('price').getBoundingClientRect().top), msgTop: Math.round(document.getElementById('message').getBoundingClientRect().top) };
  for (const d of document.querySelectorAll('details')) d.open = true;
  a.openedControls = controls().length; a.openedWords = words(false); a.openedScreens = Math.round(document.documentElement.scrollHeight / vh * 10) / 10; a.folds = document.querySelectorAll('details').length;
  return a;
});
out.firstCount = out.firstControls.length;
console.log(JSON.stringify(out, null, 1));
await browser.close();
