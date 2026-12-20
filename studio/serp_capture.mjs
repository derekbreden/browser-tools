#!/usr/bin/env node
/**
 * Capture visible organic Google results via Playwright on demand.
 * Never attempts to bypass CAPTCHAs or bot checks — fails cleanly if challenged.
 *
 * Usage:
 *   node studio/serp_capture.mjs "<query>" [--device desktop|phone]
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadPlaywright() {
  const candidates = [];
  if (process.env.PLAYWRIGHT_PATH) candidates.push(process.env.PLAYWRIGHT_PATH);
  candidates.push(
    __dirname,
    path.resolve(__dirname, '..'),
    path.resolve(__dirname, '../../bomcad/web/app'),
    path.resolve(__dirname, '../../howmuchshouldichargefor.com'),
    process.cwd(),
  );
  for (const dir of candidates) {
    try {
      const anchor = fs.existsSync(dir) && fs.statSync(dir).isDirectory()
        ? path.join(dir, 'package.json')
        : dir;
      const pw = createRequire(anchor)('playwright');
      if (pw && pw.chromium) return pw;
    } catch {}
  }
  throw new Error('Could not locate Playwright package');
}

async function main() {
  const args = process.argv.slice(2);
  let query = null;
  let device = 'desktop';
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--device') device = args[++i] || 'desktop';
    else if (!args[i].startsWith('--') && query === null) query = args[i];
  }
  if (!query) throw new Error('Missing search query');

  const pw = loadPlaywright();
  const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const executablePath = fs.existsSync(macChrome) ? macChrome : undefined;
  const viewport = device === 'phone' ? { width: 375, height: 812 } : { width: 1280, height: 800 };

  const browser = await pw.chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });
  try {
    const ctx = await browser.newContext({
      viewport,
      deviceScaleFactor: 2,
      locale: 'en-US',
    });
    const page = await ctx.newPage();
    const url = 'https://www.google.com/search?q=' + encodeURIComponent(query);
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await page.waitForTimeout(800);

    const check = await page.evaluate(() => {
      const href = location.href;
      const text = (document.body.innerText || '').toLowerCase();
      if (href.includes('/sorry/') || text.includes('unusual traffic') || document.querySelector('form#captcha-form, iframe[src*="recaptcha"]')) {
        return { challenge: true, list: [] };
      }
      const entries = new Map();
      for (const heading of document.querySelectorAll('#search h3, h3')) {
        const link = heading.closest('a[href]');
        const title = (heading.innerText || '').trim();
        if (!link || !title || !link.href.startsWith('http') || entries.has(link.href)) continue;
        if (link.hostname === 'www.google.com' || link.hostname.endsWith('.google.com')) continue;
        const result = heading.closest('.tF2Cxc, .MjjYud, [data-hveid]');
        const description = result?.querySelector('.VwiC3b, [data-sncf]')?.innerText.trim() ?? '';
        entries.set(link.href, { title, description, url: link.href });
      }
      return { challenge: false, list: [...entries.values()].slice(0, 10) };
    });

    process.stdout.write(JSON.stringify(check) + '\n');
  } finally {
    await browser.close();
  }
}

main().catch(err => {
  console.error(err.message || String(err));
  process.exit(1);
});
