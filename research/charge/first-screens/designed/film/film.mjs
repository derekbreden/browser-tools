// node film.mjs <name> <out-dir> : drives one screen's price by keyboard along a fixed path and saves a frame
// per step into <out-dir>/<name>/, so three screens filmed separately stay in step with each other.
import { createRequire } from 'node:module';
import { mkdirSync, rmSync } from 'node:fs';
const require = createRequire('/Users/derekbredensteiner/Developer/bomcad/web/app/');
const { chromium } = require('playwright');
const name = process.argv[2];
const dir = new URL('../', import.meta.url).pathname;
const out = `${process.argv[3].replace(/\/$/, '')}/${name}/`;
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
// [price to reach, frames to take getting there, frames to rest once there]
const path = [[100, 0, 10], [40, 12, 10], [450, 34, 14], [100, 26, 6]];
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
await page.goto('file://' + dir + name + '.html'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(3500);
// Filmed by keyboard, shown as a thumb would see it: no focus rings.
await page.addStyleTag({ content: '*:focus, *:focus-visible { outline: none !important; }' });
const slider = page.locator('[role=slider]').first();
await slider.focus();
const now = async () => Number(await slider.getAttribute('aria-valuenow'));
const settle = async () => { let a = await now(), same = 0; for (let k = 0; k < 40 && same < 4; k++) { await page.waitForTimeout(35); const b = await now(); same = b === a ? same + 1 : 0; a = b; } return a; };
let n = 0, from = await now();
const shoot = async () => { await page.screenshot({ path: `${out}${String(n++).padStart(3, '0')}.png` }); };
for (const [to, steps, rest] of path) {
  for (let i = 1; i <= steps; i++) {
    const want = from * Math.pow(to / from, i / steps);
    // The shown price glides after each key, so wait for it to rest before deciding on the next.
    let v = await settle();
    for (let guard = 0; guard < 40 && (to > from ? v < want - 0.5 : v > want + 0.5); guard++) {
      await page.keyboard.press(to > from ? 'ArrowRight' : 'ArrowLeft');
      v = await settle();
    }
    await shoot();
  }
  for (let i = 0; i < rest; i++) { await page.waitForTimeout(60); await shoot(); }
  from = await now();
}
console.log(name, 'frames', n, 'ended at', await now());
await browser.close();
