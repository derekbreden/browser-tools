#!/usr/bin/env node
/**
 * Real executable Playwright DOM & state invariant checker.
 *
 * Renders any local HTML file or HTTP(S) URL in real headless Chromium at both
 * mobile (375x812) and desktop (1280x800) viewports and runs real assertions
 * promoted from studio/lessons.json and studio/wrenches/*.json:
 *   - no-runtime-errors
 *   - no-horizontal-overflow
 *   - no-layout-collisions
 *   - wcag-contrast
 *   - no-zero-cost-disclaimer
 *   - screen1-clarity (door-first vs working-tool)
 *   - interactive behavioral invariants (via --spec)
 *
 * Usage:
 *   node studio/check_page.mjs <url-or-file> [--mode working-tool|door-first|page]
 *                              [--root <dir>] [--spec <spec.json>]
 *                              [--viewports 375x812,1280x800] [--json]
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
};

function loadPlaywright() {
  const candidates = [];
  if (process.env.PLAYWRIGHT_PATH) {
    candidates.push(process.env.PLAYWRIGHT_PATH);
  }
  candidates.push(
    __dirname,
    path.resolve(__dirname, '..'),
    path.resolve(__dirname, '../../bomcad/web/app'),
    path.resolve(__dirname, '../../howmuchshouldichargefor.com'),
    process.cwd(),
  );
  const errors = [];
  for (const dir of candidates) {
    try {
      const anchor = fs.existsSync(dir) && fs.statSync(dir).isDirectory()
        ? path.join(dir, 'package.json')
        : dir;
      const req = createRequire(anchor);
      const pw = req('playwright');
      if (pw && pw.chromium) return pw;
    } catch (err) {
      errors.push(`${dir}: ${err.message}`);
    }
  }
  throw new Error(`Could not locate Playwright package. Tried:\n${errors.join('\n')}`);
}

function findChromeExecutable() {
  const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  if (fs.existsSync(macChrome)) return macChrome;
  return undefined;
}

function parseArgs(argv) {
  const opts = {
    target: null,
    mode: null,
    root: null,
    spec: null,
    viewports: [
      { name: 'mobile', width: 375, height: 812 },
      { name: 'desktop', width: 1280, height: 800 },
    ],
    json: false,
  };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--mode') opts.mode = argv[++i];
    else if (arg === '--root') opts.root = argv[++i];
    else if (arg === '--spec') opts.spec = argv[++i];
    else if (arg === '--json') opts.json = true;
    else if (arg === '--viewports') {
      const raw = argv[++i] || '';
      opts.viewports = raw.split(',').filter(Boolean).map((item, idx) => {
        const m = item.trim().match(/^(?:([a-z0-9_-]+):)?(\d+)x(\d+)$/i);
        if (!m) throw new Error(`Invalid viewport spec: ${item}`);
        const width = Number(m[2]);
        const height = Number(m[3]);
        const name = m[1] || (width <= 500 ? 'mobile' : width >= 1000 ? 'desktop' : `vp-${idx}`);
        return { name, width, height };
      });
    } else if (!arg.startsWith('--')) {
      rest.push(arg);
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  if (!rest.length) {
    throw new Error('Missing target URL or local HTML file path');
  }
  opts.target = rest[0];
  return opts;
}

async function startStaticServer(rootDir) {
  const absRoot = path.resolve(rootDir);
  const server = http.createServer((req, res) => {
    try {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let rel = urlPath.replace(/^\/+/, '');
      if (!rel) rel = 'index.html';
      let candidate = path.resolve(absRoot, rel);
      if (!candidate.startsWith(absRoot + path.sep) && candidate !== absRoot) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
        candidate = path.join(candidate, 'index.html');
      } else if (!fs.existsSync(candidate) && fs.existsSync(candidate + '.html')) {
        candidate = candidate + '.html';
      }
      if (!fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(candidate).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(candidate).pipe(res);
    } catch (err) {
      res.writeHead(500);
      res.end(String(err.message || err));
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const addr = server.address();
  return { server, port: addr.port, root: absRoot };
}

/**
 * In-page DOM audit executed inside real Chromium at the active viewport.
 */
async function auditDom(page, { mode, checkScreen1 = true }) {
  return page.evaluate(({ mode, checkScreen1 }) => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    function shortSelector(el) {
      if (!el || el.nodeType !== 1) return '';
      if (el.id) return `#${el.id}`;
      const tag = el.tagName.toLowerCase();
      const cls = typeof el.className === 'string'
        ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.')
        : '';
      return cls ? `${tag}.${cls}` : tag;
    }

    function directText(el) {
      let out = '';
      for (const node of el.childNodes) {
        if (node.nodeType === 3) out += node.nodeValue || '';
      }
      return out.replace(/\s+/g, ' ').trim();
    }

    function isHiddenByAncestor(el) {
      if (typeof el.checkVisibility === 'function') {
        try {
          if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true, contentVisibilityAuto: true })) {
            return true;
          }
        } catch {}
      }
      let cur = el;
      while (cur && cur.nodeType === 1) {
        if (cur.hasAttribute('hidden')) return true;
        if (cur.getAttribute('aria-hidden') === 'true') return true;
        if (cur.tagName === 'DETAILS' && !cur.open) {
          const summary = cur.querySelector(':scope > summary');
          if (!summary || !summary.contains(el)) return true;
        }
        const st = getComputedStyle(cur);
        if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) <= 0.05) {
          return true;
        }
        if (cur !== el && (st.overflow === 'hidden' || st.overflowY === 'hidden' || st.overflow === 'clip')) {
          const cr = cur.getBoundingClientRect();
          if (cr.height < 2 || cr.width < 2) return true;
        }
        cur = cur.parentElement;
      }
      return false;
    }

    function isVisuallyVisible(el) {
      if (!el || el.nodeType !== 1) return false;
      if (isHiddenByAncestor(el)) return false;
      const rect = el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return false;
      const st = getComputedStyle(el);
      if (st.clipPath === 'inset(50%)' || (rect.width <= 2 && rect.height <= 2)) return false;
      return true;
    }

    function parseColor(str) {
      if (!str || str === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
      const m = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i);
      if (!m) return null;
      return {
        r: Number(m[1]),
        g: Number(m[2]),
        b: Number(m[3]),
        a: m[4] === undefined ? 1 : Number(m[4]),
      };
    }

    function composite(fg, bg) {
      const a = fg.a + bg.a * (1 - fg.a);
      if (a <= 0) return { r: 255, g: 255, b: 255, a: 1 };
      return {
        r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / a,
        g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / a,
        b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / a,
        a,
      };
    }

    function effectiveBackground(el) {
      const layers = [];
      let cur = el;
      let hasGradient = false;
      while (cur && cur.nodeType === 1) {
        const st = getComputedStyle(cur);
        if (st.backgroundImage && st.backgroundImage !== 'none' && !st.backgroundImage.includes('repeating-linear-gradient')) {
          hasGradient = true;
        }
        const c = parseColor(st.backgroundColor);
        if (c && c.a > 0) {
          layers.push(c);
          if (c.a >= 0.999) break;
        }
        cur = cur.parentElement;
      }
      let bg = { r: 255, g: 255, b: 255, a: 1 };
      for (let i = layers.length - 1; i >= 0; i--) {
        bg = composite(layers[i], bg);
      }
      return { color: bg, hasGradient };
    }

    function relLuminance(c) {
      const ch = [c.r, c.g, c.b].map(v => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    }

    function contrastRatio(c1, c2) {
      const l1 = relLuminance(c1);
      const l2 = relLuminance(c2);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    }

    function toHex(c) {
      const h = v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');
      return `#${h(c.r)}${h(c.g)}${h(c.b)}`;
    }

    function isInsideSvg(el) {
      return Boolean(el.closest && el.closest('svg'));
    }

    // 1. Horizontal overflow
    const scrollWidth = Math.ceil(document.documentElement.scrollWidth);
    const clientWidth = Math.ceil(document.documentElement.clientWidth);
    const overflowPx = Math.max(0, scrollWidth - clientWidth);
    const overflowOffenders = [];
    if (overflowPx > 1) {
      for (const el of document.querySelectorAll('body *')) {
        if (isInsideSvg(el) || !isVisuallyVisible(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.right > clientWidth + 2 && r.width > 10) {
          overflowOffenders.push({
            selector: shortSelector(el),
            right: Math.round(r.right),
            width: Math.round(r.width),
            text: (el.innerText || '').trim().slice(0, 60),
          });
          if (overflowOffenders.length >= 6) break;
        }
      }
    }

    // 2. Screen-1 clarity (evaluated at scrollY = 0 before scrolling for occlusion)
    let screen1 = { passed: true, mode, details: [], metrics: {} };
    if (checkScreen1) {
      const bodyTextAboveFold = [];
      const foldControls = [];
      const giantTotals = [];
      const doors = [];
      let emailGateFound = null;
      let blurredResultFound = null;

      for (const el of document.querySelectorAll('body *')) {
        if (isInsideSvg(el) || !isVisuallyVisible(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.bottom <= 0 || r.top >= vh) continue;

        const st = getComputedStyle(el);
        const tag = el.tagName.toLowerCase();
        const txt = directText(el);

        if (st.filter && /blur\(\s*[1-9]/i.test(st.filter) && (el.innerText || '').trim().length > 0) {
          blurredResultFound = shortSelector(el);
        }
        if (tag === 'input' && (el.type === 'email' || /email/i.test(el.name || '') || /email/i.test(el.placeholder || ''))) {
          emailGateFound = shortSelector(el);
        }
        if (txt) {
          bodyTextAboveFold.push(txt);
          const fontSize = parseFloat(st.fontSize) || 14;
          if (fontSize >= 32 && /^\s*\$[\d,.]+/.test(txt)) {
            giantTotals.push({ selector: shortSelector(el), text: txt, fontSize: Math.round(fontSize) });
          }
        }
        if (['input', 'select', 'textarea'].includes(tag) && el.type !== 'hidden') {
          foldControls.push({ selector: shortSelector(el), tag, type: el.type || '', top: Math.round(r.top) });
        }
        if (tag === 'button' && (el.classList.contains('start-door') || el.hasAttribute('data-open-mode') || el.getBoundingClientRect().height >= 72)) {
          doors.push({ selector: shortSelector(el), text: (el.innerText || '').trim().slice(0, 60) });
        }
      }

      const foldJoined = bodyTextAboveFold.join(' ');
      if (emailGateFound) {
        screen1.passed = false;
        screen1.details.push(`Dark-pattern email input visible on Screen 1 (${emailGateFound})`);
      }
      if (/enter your email to (?:see|unlock|get|view)|sign up to (?:see|unlock|view)|create (?:a free )?account to/i.test(foldJoined)) {
        screen1.passed = false;
        screen1.details.push('Dark-pattern sign-up/email gate copy detected above the fold');
      }
      if (blurredResultFound) {
        screen1.passed = false;
        screen1.details.push(`Dark-pattern blurred result detected above the fold (${blurredResultFound})`);
      }

      // Wrench #1: Screen-1 capability/formula-parameter bloat
      const hasFormulaBloat =
        (/pay myself/i.test(foldJoined) && /\b\d+\s*h\/wk\b/i.test(foldJoined)) ||
        (/pay myself/i.test(foldJoined) && /paid off/i.test(foldJoined) && /hands-on/i.test(foldJoined));
      if (hasFormulaBloat) {
        screen1.passed = false;
        screen1.details.push('Screen-1 capability bloat (Wrench #1): internal labor/payback formula parameters exposed in opening top-level controls');
      }
      if (vw <= 420 && foldControls.length > 14) {
        screen1.passed = false;
        screen1.details.push(`Too many simultaneous form controls (${foldControls.length}) visible above the fold at ${vw}px without progressive disclosure`);
      }

      if (mode === 'door-first') {
        if (giantTotals.length > 0) {
          screen1.passed = false;
          screen1.details.push(
            `Premature giant pre-computed total on Screen 1 (Wrench #2): ${giantTotals.map(g => `${g.text} (${g.fontSize}px at ${g.selector})`).join(', ')}`
          );
        }
        const minDoors = vw >= 900 ? 2 : 1;
        if (doors.length < minDoors) {
          screen1.passed = false;
          screen1.details.push(`door-first mode expects at least ${minDoors} visible opening door(s) above the fold, found ${doors.length}`);
        }
      } else if (mode === 'page') {
        // page mode (directory, reference, viewer, or 404): verify a visible link or control is reachable near the top
        const allInteractive = [...document.querySelectorAll('a[href], summary, button, input:not([type=hidden]), select, textarea')]
          .filter(el => !isInsideSvg(el) && isVisuallyVisible(el));
        const firstInteractive = allInteractive[0];
        if (!firstInteractive) {
          screen1.passed = false;
          screen1.details.push('page mode found no visible interactive links or controls');
        } else if (firstInteractive.getBoundingClientRect().top > vh * 1.25) {
          screen1.passed = false;
          screen1.details.push(`First interactive link/control (${shortSelector(firstInteractive)}) is buried below the fold at y=${Math.round(firstInteractive.getBoundingClientRect().top)}px`);
        }
      } else {
        // working-tool mode: ensure primary interactive input is near the top (not buried under article filler)
        const allInputs = [...document.querySelectorAll('input:not([type=hidden]), select, textarea, button')]
          .filter(el => !isInsideSvg(el) && isVisuallyVisible(el));
        const firstInput = allInputs[0];
        if (!firstInput) {
          screen1.passed = false;
          screen1.details.push('working-tool mode found no visible interactive controls');
        } else if (firstInput.getBoundingClientRect().top > vh * 1.25) {
          screen1.passed = false;
          screen1.details.push(`First interactive control (${shortSelector(firstInput)}) is buried below the fold at y=${Math.round(firstInput.getBoundingClientRect().top)}px`);
        }
      }

      screen1.metrics = {
        foldControlCount: foldControls.length,
        doorCount: doors.length,
        giantTotals: giantTotals.length,
      };
    }

    // 3. Zero-cost disclaimer check ("after costs" / "after fees" / "after expenses" when cost/fee inputs are $0)
    const zeroCostViolations = [];
    const costInputRe = /(cost|expense|supplies|ingredient|material|perkg|other|overhead|shipping|postage|packaging|deduct)/i;
    const feeInputRe = /(fee|fees|commission|platform)/i;
    const disclaimerRe = /\bafter\s+(?:your\s+)?(?:costs?|fees?|expenses?|deductions?)(?:\s+and\s+(?:costs?|fees?|expenses?|deductions?))?\b/i;

    const costInputs = [];
    const feeInputs = [];
    for (const input of document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]), select')) {
      if (input.type === 'text' && !/^[\d.$,\s-]*$/.test((input.value || '').trim())) continue;
      const labelEl = input.closest('label') || (input.id ? document.querySelector(`label[for="${CSS.escape(input.id)}"]`) : null);
      const hint = [
        input.id,
        input.name,
        input.getAttribute('data-val') || '',
        input.getAttribute('aria-label') || '',
        input.placeholder || '',
        labelEl ? labelEl.textContent : '',
      ].join(' ');
      const raw = (input.value || '').trim();
      const num = raw === '' ? 0 : Number(raw.replace(/[$,\s]/g, ''));
      if (!Number.isFinite(num)) continue;
      const rec = {
        selector: shortSelector(input),
        label: hint.replace(/\s+/g, ' ').trim().slice(0, 60),
        value: num,
      };
      if (feeInputRe.test(hint)) feeInputs.push(rec);
      if (costInputRe.test(hint)) costInputs.push(rec);
    }

    const visibleText = (document.body.innerText || '').replace(/\s+/g, ' ');
    const positiveMoney = '(?:\\$(?:[1-9]\\d*(?:\\.\\d+)?|0\\.(?:0[1-9]|[1-9]\\d*)))';
    const hasPositiveCostLine = new RegExp(`(?:\\b(?:costs?(?:\\s+before[^$\\n]{0,20})?|expenses?|ingredients?|filament|plastic|supplies|materials?|power|electricity)\\s*[:=]?\\s*${positiveMoney}|${positiveMoney}\\s+(?:of|in|for)\\s+(?:costs?|expenses?|gas|car\\s+wear|mileage|supplies|materials?|ingredients?|filament|plastic|power))`, 'i').test(visibleText);
    const hasPositiveFeeLine = new RegExp(`\\b(?:fees?|table\\s+fees?|platform\\s+fees?)\\s*[:=]?\\s*${positiveMoney}`, 'i').test(visibleText);
    const explicitZeroCostLine = /\b(?:total\s+)?(?:costs?|expenses?)\s*[:=]?\s*\$0(?:\.00)?\b/i.test(visibleText);
    const explicitZeroFeeLine = /\b(?:fees?|table\s+fees?|platform\s+fees?)\s*[:=]?\s*\$0(?:\.00)?\b/i.test(visibleText);

    const totalCalcInputs = document.querySelectorAll('input:not([type=hidden]):not([type=file]), select').length;
    const allCostInputsZero = costInputs.length > 0 && costInputs.every(c => c.value === 0);
    const allFeeInputsZero = feeInputs.length > 0 && feeInputs.every(c => c.value === 0);

    const costsAreZero = mode !== 'page' && (!hasPositiveCostLine) && (allCostInputsZero || explicitZeroCostLine || (costInputs.length === 0 && totalCalcInputs > 0));
    const feesAreZero = mode !== 'page' && (!hasPositiveFeeLine) && (allFeeInputsZero || explicitZeroFeeLine || (feeInputs.length === 0 && totalCalcInputs > 0));

    for (const el of document.querySelectorAll('body *')) {
      if (isInsideSvg(el) || !isVisuallyVisible(el)) continue;
      const dt = directText(el);
      const txt = dt || (el.children.length === 0 ? (el.textContent || '').replace(/\s+/g, ' ').trim() : '');
      if (!txt) continue;
      const match = txt.match(disclaimerRe);
      if (!match) continue;
      const phrase = match[0];
      const mentionsFees = /\bfees?\b/i.test(phrase);
      const mentionsCosts = /\b(?:costs?|expenses?|deductions?)\b/i.test(phrase);
      const violated = (mentionsFees && feesAreZero) || (mentionsCosts && costsAreZero);
      if (violated) {
        zeroCostViolations.push({
          selector: shortSelector(el),
          phrase,
          context: txt.slice(0, 120),
          costInputs: costInputs.slice(0, 6),
          feeInputs: feeInputs.slice(0, 6),
        });
      }
    }

    // 4. WCAG contrast check on visible headings, labels, body copy, and interactive controls
    const contrastViolations = [];
    const contrastSelectors = 'h1, h2, h3, h4, label, button, a[href], summary, p, span, strong, output, li, th, td';
    const seenTextNodes = new Set();
    for (const el of document.querySelectorAll(contrastSelectors)) {
      if (isInsideSvg(el) || !isVisuallyVisible(el)) continue;
      if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
      const txt = directText(el);
      if (!txt || txt.length < 2) continue;
      // Ignore pure punctuation / arrow icons
      if (/^[→←↗↓↑·•—–\-+$€£%/:|×]+$/.test(txt)) continue;
      const key = `${shortSelector(el)}::${txt.slice(0, 40)}`;
      if (seenTextNodes.has(key)) continue;
      seenTextNodes.add(key);

      const st = getComputedStyle(el);
      const fgRaw = parseColor(st.color);
      if (!fgRaw) continue;
      const bgInfo = effectiveBackground(el);
      if (bgInfo.hasGradient) continue;
      const fg = fgRaw.a < 0.999 ? composite(fgRaw, bgInfo.color) : fgRaw;
      const ratio = contrastRatio(fg, bgInfo.color);
      const fontSize = parseFloat(st.fontSize) || 14;
      const fontWeight = parseInt(st.fontWeight, 10) || 400;
      const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
      const required = isLarge ? 3.0 : 4.5;

      if (ratio + 0.02 < required) {
        contrastViolations.push({
          selector: shortSelector(el),
          text: txt.slice(0, 60),
          fg: toHex(fg),
          bg: toHex(bgInfo.color),
          ratio: Number(ratio.toFixed(2)),
          required,
          fontSize: Number(fontSize.toFixed(1)),
          fontWeight,
        });
      }
    }

    // 5. Layout collisions & occluded controls
    const collisions = [];
    const interactive = [...document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, summary')]
      .filter(el => !isInsideSvg(el) && isVisuallyVisible(el) && !el.disabled);

    function areRelated(a, b) {
      if (a === b || a.contains(b) || b.contains(a)) return true;
      const la = a.closest('label');
      const lb = b.closest('label');
      if (la && lb && la === lb) return true;
      return false;
    }

    function isStickyOrFixed(el) {
      let cur = el;
      while (cur && cur.nodeType === 1) {
        const pos = getComputedStyle(cur).position;
        if (pos === 'fixed' || pos === 'sticky') return true;
        cur = cur.parentElement;
      }
      return false;
    }

    function clipRectToAncestors(el, r) {
      let left = r.left, top = r.top, right = r.right, bottom = r.bottom;
      let cur = el.parentElement;
      while (cur && cur.nodeType === 1 && cur !== document.body && cur !== document.documentElement) {
        const st = getComputedStyle(cur);
        const clipX = ['hidden', 'auto', 'scroll', 'clip'].includes(st.overflowX);
        const clipY = ['hidden', 'auto', 'scroll', 'clip'].includes(st.overflowY);
        if (clipX || clipY) {
          const cr = cur.getBoundingClientRect();
          if (clipX) { left = Math.max(left, cr.left); right = Math.min(right, cr.right); }
          if (clipY) { top = Math.max(top, cr.top); bottom = Math.min(bottom, cr.bottom); }
          if (right <= left || bottom <= top) return null;
        }
        cur = cur.parentElement;
      }
      return { left, top, right, bottom, width: right - left, height: bottom - top };
    }

    function clippedClientRects(el) {
      const out = [];
      for (const r of el.getClientRects()) {
        if (r.width <= 2 || r.height <= 2) continue;
        const c = clipRectToAncestors(el, r);
        if (c && c.width > 2 && c.height > 2) out.push(c);
      }
      return out;
    }

    function boxesOverlap(aEl, bEl) {
      const aRects = clippedClientRects(aEl);
      const bRects = clippedClientRects(bEl);
      for (const ar of aRects) {
        for (const br of bRects) {
          const ix = Math.min(ar.right, br.right) - Math.max(ar.left, br.left);
          const iy = Math.min(ar.bottom, br.bottom) - Math.max(ar.top, br.top);
          if (ix <= 4 || iy <= 4) continue;
          const interArea = ix * iy;
          const minArea = Math.min(ar.width * ar.height, br.width * br.height);
          if (minArea > 0 && interArea / minArea > 0.2) {
            return Math.round((interArea / minArea) * 100);
          }
        }
      }
      return 0;
    }

    // Pairwise overlap check on interactive controls + direct headings/labels
    const boxEls = [...new Set([
      ...interactive,
      ...[...document.querySelectorAll('h1, h2, h3, label, p, strong, output')]
        .filter(el => !isInsideSvg(el) && isVisuallyVisible(el) && directText(el).length > 0),
    ])].map(el => ({ el, rect: clipRectToAncestors(el, el.getBoundingClientRect()), fixed: isStickyOrFixed(el) }))
      .filter(item => item.rect && item.rect.width > 2 && item.rect.height > 2);

    for (let i = 0; i < boxEls.length; i++) {
      for (let j = i + 1; j < boxEls.length; j++) {
        const A = boxEls[i];
        const B = boxEls[j];
        if (areRelated(A.el, B.el)) continue;
        if (A.fixed !== B.fixed) continue;
        // Fast bounding-box reject before exact line-rect check
        const bx = Math.min(A.rect.right, B.rect.right) - Math.max(A.rect.left, B.rect.left);
        const by = Math.min(A.rect.bottom, B.rect.bottom) - Math.max(A.rect.top, B.rect.top);
        if (bx <= 4 || by <= 4) continue;
        const pct = boxesOverlap(A.el, B.el);
        if (pct > 0) {
          collisions.push({
            type: 'overlap',
            a: { selector: shortSelector(A.el), text: (A.el.innerText || A.el.value || '').trim().slice(0, 40) },
            b: { selector: shortSelector(B.el), text: (B.el.innerText || B.el.value || '').trim().slice(0, 40) },
            overlapPct: pct,
          });
          if (collisions.length >= 10) break;
        }
      }
      if (collisions.length >= 10) break;
    }

    // Occlusion check on visible interactive controls (scroll into center, check elementFromPoint)
    const occlusions = [];
    const savedScroll = window.scrollY;
    for (const el of interactive.slice(0, 40)) {
      el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      const cx = Math.max(1, Math.min(vw - 2, r.left + r.width / 2));
      const cy = Math.max(1, Math.min(vh - 2, r.top + r.height / 2));
      const hit = document.elementFromPoint(cx, cy);
      if (hit && !areRelated(el, hit)) {
        // Allow sticky topbar only if el wasn't centered away from it; re-test with offset if hit is sticky header
        if (isStickyOrFixed(hit) && !isStickyOrFixed(el)) continue;
        occlusions.push({
          type: 'occluded',
          target: { selector: shortSelector(el), text: (el.innerText || el.value || '').trim().slice(0, 40) },
          occludedBy: { selector: shortSelector(hit), text: (hit.innerText || '').trim().slice(0, 40) },
        });
        if (occlusions.length >= 6) break;
      }
    }
    window.scrollTo(0, savedScroll);

    return {
      viewport: { width: vw, height: vh },
      overflow: { passed: overflowPx <= 1, overflowPx, scrollWidth, clientWidth, offenders: overflowOffenders },
      collisions: { passed: collisions.length === 0 && occlusions.length === 0, overlaps: collisions, occlusions },
      contrast: { passed: contrastViolations.length === 0, violations: contrastViolations.slice(0, 12), totalViolations: contrastViolations.length },
      zeroCostDisclaimer: { passed: zeroCostViolations.length === 0, violations: zeroCostViolations },
      screen1,
    };
  }, { mode, checkScreen1 });
}

async function runAction(page, step) {
  const { action, selector, value } = step;
  if (action === 'click') {
    await page.locator(selector).first().click();
  } else if (action === 'fill') {
    const loc = page.locator(selector).first();
    await loc.fill(String(value));
    await loc.dispatchEvent('input');
    await loc.dispatchEvent('change');
  } else if (action === 'select') {
    await page.locator(selector).first().selectOption(String(value));
  } else if (action === 'check') {
    await page.locator(selector).first().check();
  } else if (action === 'uncheck') {
    await page.locator(selector).first().uncheck();
  } else if (action === 'wait') {
    await page.waitForTimeout(Number(value) || 150);
  } else {
    throw new Error(`Unsupported spec action: ${action}`);
  }
  await page.waitForTimeout(80);
}

async function runInteractiveSpec(browser, url, spec, mode) {
  const results = [];
  const vp = spec.viewport || { width: 1280, height: 800 };

  // 1. Setup + post-setup DOM audit (e.g., verify active workspace after entering a door)
  if (spec.postSetupAudit) {
    for (const viewport of spec.postSetupViewports || [
      { name: 'mobile', width: 375, height: 812 },
      { name: 'desktop', width: 1280, height: 800 },
    ]) {
      const ctx = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 2, colorScheme: 'light' });
      const page = await ctx.newPage();
      const pageErrors = [];
      page.on('pageerror', e => pageErrors.push(e.message));
      await page.goto(url, { waitUntil: 'networkidle' }).catch(() => page.goto(url, { waitUntil: 'load' }));
      for (const step of spec.setup || []) await runAction(page, step);
      const audit = await auditDom(page, { mode, checkScreen1: false });
      const ok = pageErrors.length === 0 && audit.overflow.passed && audit.collisions.passed && audit.contrast.passed && audit.zeroCostDisclaimer.passed;
      results.push({
        check: `post-setup-audit:${viewport.name}`,
        passed: ok,
        pageErrors,
        overflow: audit.overflow,
        collisions: audit.collisions,
        contrast: audit.contrast,
        zeroCostDisclaimer: audit.zeroCostDisclaimer,
      });
      await ctx.close();
    }
  }

  // 2. Headline update assertions (catches orphan-change-dead-headline)
  for (const testCase of spec.headlineUpdates || []) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, colorScheme: 'light' });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'networkidle' }).catch(() => page.goto(url, { waitUntil: 'load' }));
    for (const step of [...(spec.setup || []), ...(testCase.setup || [])]) await runAction(page, step);
    const before = (await page.locator(testCase.headline).first().innerText()).trim();
    if (testCase.action === 'click') {
      await runAction(page, { action: 'click', selector: testCase.input });
    } else {
      await runAction(page, { action: 'fill', selector: testCase.input, value: testCase.value });
    }
    const after = (await page.locator(testCase.headline).first().innerText()).trim();
    const changed = before !== after && after.length > 0;
    const matchesExpected = testCase.expectContains ? after.includes(testCase.expectContains) : true;
    results.push({
      check: `headline-updates:${testCase.name || testCase.input}`,
      passed: changed && matchesExpected,
      before,
      after,
      detail: !changed
        ? `Headline ${testCase.headline} stayed unchanged (${JSON.stringify(before)}) after mutating ${testCase.input}`
        : (!matchesExpected ? `Headline ${JSON.stringify(after)} did not contain ${JSON.stringify(testCase.expectContains)}` : 'Headline updated as expected'),
    });
    await ctx.close();
  }

  // 3. Private cost/wage isolation assertions (buyer copy stays byte-identical)
  for (const testCase of spec.privateCostIsolation || []) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, colorScheme: 'light' });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'networkidle' }).catch(() => page.goto(url, { waitUntil: 'load' }));
    for (const step of [...(spec.setup || []), ...(testCase.setup || [])]) await runAction(page, step);
    const before = await page.locator(testCase.buyerCopy).first().innerText();
    for (const step of testCase.mutate || [{ action: 'fill', selector: testCase.privateInput, value: testCase.value }]) {
      await runAction(page, step);
    }
    const after = await page.locator(testCase.buyerCopy).first().innerText();
    const identical = before === after;
    const leaked = (testCase.forbiddenSubstrings || []).filter(s => after.toLowerCase().includes(s.toLowerCase()));
    results.push({
      check: `private-cost-isolation:${testCase.name || testCase.privateInput}`,
      passed: identical && leaked.length === 0,
      before,
      after,
      leaked,
      detail: !identical
        ? `Buyer-facing copy (${testCase.buyerCopy}) changed when private cost was edited`
        : (leaked.length ? `Buyer-facing copy leaked private terms: ${leaked.join(', ')}` : 'Buyer-facing copy stayed byte-identical'),
    });
    await ctx.close();
  }

  // 4. Saved/confirmed quote immutability assertions
  for (const testCase of spec.savedQuoteImmutability || []) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, colorScheme: 'light' });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'networkidle' }).catch(() => page.goto(url, { waitUntil: 'load' }));
    for (const step of [...(spec.setup || []), ...(testCase.setup || [])]) await runAction(page, step);
    if (testCase.saveAction) await runAction(page, testCase.saveAction);
    const savedBefore = await page.locator(testCase.savedSelector).first().innerText();
    for (const step of testCase.mutate || []) await runAction(page, step);
    const savedAfter = await page.locator(testCase.savedSelector).first().innerText();
    const intact = savedBefore.trim().length > 0 && savedBefore === savedAfter;
    results.push({
      check: `saved-quote-immutability:${testCase.name || testCase.savedSelector}`,
      passed: intact,
      before: savedBefore,
      after: savedAfter,
      detail: intact ? 'Saved quote remained untouched after trial edits' : 'Saved quote was empty or overwritten by later trial edits',
    });
    await ctx.close();
  }

  // 5. Dynamic zero-cost disclaimer check
  if (spec.zeroCostCheck) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, colorScheme: 'light' });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'networkidle' }).catch(() => page.goto(url, { waitUntil: 'load' }));
    for (const step of [...(spec.setup || []), ...(spec.zeroCostCheck.setup || [])]) await runAction(page, step);
    for (const inp of spec.zeroCostCheck.inputs || []) {
      await runAction(page, { action: 'fill', selector: inp.selector, value: inp.value ?? '0' });
    }
    const audit = await auditDom(page, { mode, checkScreen1: false });
    results.push({
      check: 'zero-cost-disclaimer-dynamic',
      passed: audit.zeroCostDisclaimer.passed,
      violations: audit.zeroCostDisclaimer.violations,
      detail: audit.zeroCostDisclaimer.passed
        ? 'No bogus "after costs/fees" copy when costs are $0'
        : `Bogus zero-cost disclaimer shown: ${audit.zeroCostDisclaimer.violations.map(v => v.phrase).join(', ')}`,
    });
    await ctx.close();
  }

  return results;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const spec = opts.spec ? JSON.parse(fs.readFileSync(opts.spec, 'utf8')) : null;
  const mode = opts.mode || (spec && spec.mode) || 'working-tool';
  if (!['working-tool', 'door-first', 'page'].includes(mode)) {
    throw new Error(`Invalid mode '${mode}' (expected 'working-tool', 'door-first', or 'page')`);
  }

  const pw = loadPlaywright();
  const executablePath = findChromeExecutable();

  let staticSrv = null;
  let targetUrl = opts.target;
  if (!/^https?:\/\//i.test(opts.target)) {
    const absFile = path.resolve(opts.target);
    if (!fs.existsSync(absFile)) {
      throw new Error(`Target file does not exist: ${absFile}`);
    }
    const rootDir = opts.root ? path.resolve(opts.root) : path.dirname(absFile);
    staticSrv = await startStaticServer(rootDir);
    const relPath = path.relative(staticSrv.root, absFile).split(path.sep).join('/');
    targetUrl = `http://127.0.0.1:${staticSrv.port}/${relPath}`;
  }

  const browser = await pw.chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });

  try {
    const viewportReports = {};
    const failures = [];

    for (const vp of opts.viewports) {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 2,
        colorScheme: 'light',
      });
      const page = await ctx.newPage();
      const pageErrors = [];
      const failedRequests = [];

      page.on('pageerror', err => pageErrors.push(String(err.message || err)));
      page.on('response', res => {
        const status = res.status();
        const rUrl = res.url();
        if (status >= 400 && !rUrl.endsWith('/favicon.ico')) {
          failedRequests.push({ url: rUrl, status });
        }
      });

      await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 15000 })
        .catch(() => page.goto(targetUrl, { waitUntil: 'load', timeout: 15000 }));
      await page.waitForTimeout(150);

      const dom = await auditDom(page, { mode, checkScreen1: true });
      const runtimePassed = pageErrors.length === 0 && failedRequests.length === 0;
      const vpPassed = runtimePassed
        && dom.overflow.passed
        && dom.collisions.passed
        && dom.contrast.passed
        && dom.zeroCostDisclaimer.passed
        && dom.screen1.passed;

      viewportReports[vp.name] = {
        viewport: `${vp.width}x${vp.height}`,
        passed: vpPassed,
        checks: {
          'no-runtime-errors': { passed: runtimePassed, pageErrors, failedRequests },
          'no-horizontal-overflow': dom.overflow,
          'no-layout-collisions': dom.collisions,
          'wcag-contrast': dom.contrast,
          'no-zero-cost-disclaimer': dom.zeroCostDisclaimer,
          'screen1-clarity': dom.screen1,
        },
      };

      for (const [checkName, checkResult] of Object.entries(viewportReports[vp.name].checks)) {
        if (!checkResult.passed) {
          failures.push(`${vp.name}/${checkName}`);
        }
      }
      await ctx.close();
    }

    let interactive = [];
    if (spec) {
      interactive = await runInteractiveSpec(browser, targetUrl, spec, mode);
      for (const item of interactive) {
        if (!item.passed) failures.push(`interactive/${item.check}`);
      }
    }

    const report = {
      target: opts.target,
      mode,
      passed: failures.length === 0,
      failures,
      viewports: viewportReports,
      interactive,
    };

    if (opts.json) {
      process.stdout.write(JSON.stringify(report, null, 2) + '\n');
    } else {
      const status = report.passed ? 'PASS' : 'FAIL';
      console.log(`[${status}] ${opts.target} (mode=${mode})`);
      for (const [vpName, vpRep] of Object.entries(viewportReports)) {
        console.log(`  ${vpName} (${vpRep.viewport}): ${vpRep.passed ? 'PASS' : 'FAIL'}`);
        for (const [k, v] of Object.entries(vpRep.checks)) {
          if (!v.passed) console.log(`    ✗ ${k}: ${JSON.stringify(v)}`);
        }
      }
      for (const item of interactive) {
        console.log(`  interactive ${item.check}: ${item.passed ? 'PASS' : 'FAIL'}${item.passed ? '' : ' — ' + item.detail}`);
      }
    }
    process.exitCode = report.passed ? 0 : 1;
  } finally {
    await browser.close();
    if (staticSrv) {
      await new Promise(resolve => staticSrv.server.close(resolve));
    }
  }
}

main().catch(err => {
  console.error(err.stack || err.message || String(err));
  process.exit(2);
});
