// A phone-sized headless Chrome that keeps its own storage between runs, as a real phone does.
// The folder you pass is the phone: run this again with the same folder and the browser
// remembers what it remembered before.
//
//   node phone.mjs /absolute/path/to/your/phone-folder
//
// Copy this file, then change the part between the lines.
import { createRequire } from 'node:module';
const require = createRequire('/Users/derekbredensteiner/Developer/bomcad/web/app/');
const { chromium } = require('playwright');
const phone = process.argv[2];
if (!phone) throw new Error('pass the folder that is your phone');
const browser = await chromium.launchPersistentContext(phone, {
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'light',
});
const page = browser.pages()[0] || await browser.newPage();
// ------------------------------------------------------------------
await page.goto('http://localhost:8795/charge/family-photos/');
await page.waitForTimeout(300);
console.log(await page.locator('h1').innerText());
console.log(await page.locator('main p').first().innerText());
// Examples of acting on a page:
//   await page.selectOption('#state', { label: 'Nebraska' });
//   await page.fill('#photos', '20');
//   await page.getByRole('button', { name: 'Copy message' }).click();
//   await page.mouse.wheel(0, 700);
await page.screenshot({ path: 'screen-1.png' });
// ------------------------------------------------------------------
await browser.close();
