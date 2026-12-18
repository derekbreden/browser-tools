// Photographs the photo pricing tool's first screen as a phone shows it on arrival.
// Run from the repository root: node research/charge/first-screens/shot.mjs
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire('/Users/derekbredensteiner/Developer/bomcad/web/app/');
const { chromium } = require('playwright');
const here = fileURLToPath(new URL('.', import.meta.url));
const tool = new URL('../../../site/charge/family-photos/index.html', import.meta.url).href;
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, colorScheme: 'dark' });
await page.goto(tool);
await page.waitForTimeout(400);
await page.screenshot({ path: here + 'now.jpg', type: 'jpeg', quality: 72 });
await browser.close();
