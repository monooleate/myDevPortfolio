// Social share images (Open Graph / Twitter), 1200×630 JPEG, one per page and
// language, written to public/og/<lang>-<slug>.jpg and committed.
//
// Not part of the build (Netlify has no Chrome). Run it by hand after adding a
// page or changing a title:
//   npm run dev -- --port 5180      (in another terminal)
//   npm run og                      (all) | npm run og -- black-hole (one slug)
//
// Zero dependencies: drives the locally installed Chrome over the DevTools
// protocol. Set CHROME_PATH / OG_BASE_URL to override the defaults.

import { spawn } from 'node:child_process';
import { projectPath } from '../src/config/paths.js';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { projectPages, SITE_URL } from '../src/config/seoContent.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'public/og');
const base = process.env.OG_BASE_URL || 'http://localhost:5180';
const only = process.argv.slice(2);

const chrome = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((p) => p && existsSync(p));
if (!chrome) throw new Error('Chrome not found, set CHROME_PATH');

const t = Object.fromEntries(['en', 'hu'].map((l) => [l, JSON.parse(readFileSync(resolve(root, `src/lang/${l}.json`), 'utf8'))]));
const dataUrl = (file, mime) => `data:${mime};base64,${readFileSync(resolve(root, file)).toString('base64')}`;
const esc = (s) => String(s).replace(/<\/?\w+>/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

// Accent colours follow the portfolio cards.
const ACCENT = {
  home: '#3b82f6', projects: '#3b82f6', pathfinder: '#a855f7', weather: '#0ea5e9', markdown: '#10b981',
  colors: '#f97316', calculator: '#6366f1', pomodoro: '#f43f5e', molecular: '#14b8a6',
  'group-testing': '#ef4444', 'black-hole': '#3b82f6', 'traffic-jam': '#ffc44d', 'game-of-life': '#7be495',
  'factory-line': '#ff8a3d', 'cutting-stock': '#b79bff', 'meat-stall': '#ff8a50', 'metronomes': '#f472b6', 'turing-patterns': '#f5b84a', 'ant-colony': '#a3e635', 'humanity-hourglass': '#ffb454', 'sixty-kilometres': '#ff9d5c', 'sky-through-time': '#8fa8ff',
  'clay-pot-bbq': '#f97316',
};

// Something worth looking at in the screenshot (runs in the page).
const PREPARE = {
  // close the intro dialog
  pathfinder: `(() => { const b = [...document.querySelectorAll('[role=dialog] button')].pop(); b?.click(); })()`,
  molecular: `(() => { const i = document.querySelector('main input, input[type=text], input'); if (!i) return;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 'C8H10N4O2'); i.dispatchEvent(new Event('input', { bubbles: true }));
    setTimeout(() => i.form?.requestSubmit(), 200); })()`,
};

// Lab pages: what to click first, which element to show and where, and how long to let it run.
const press = (n) => `document.querySelectorAll('article button')[${n}].click();`;
const LAB = {
  'factory-line': { ready: `${press(1)} [...document.querySelectorAll('article button')].find((b) => /^10\\s/.test(b.textContent)).click();`, css: 'left:500px;top:70px;width:690px;height:500px', wait: 9000 },
  'cutting-stock': { ready: `[...document.querySelectorAll('article section button')].find((b) => /^(Let it run|Indulhat)/.test(b.textContent)).click();`, pick: `[...document.querySelectorAll('article svg')].filter((s) => !s.querySelector('[role=button]') && s.clientWidth > 200).pop()`, css: 'left:560px;top:40px;width:750px;height:550px', wait: 5000 },
  'meat-stall': { ready: `const i = document.querySelector('article input[type=range]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, i.max * 0.42); i.dispatchEvent(new Event('input', { bubbles: true }));`, css: 'left:600px;top:20px;width:600px;height:590px', wait: 800 },
  metronomes: { css: 'left:560px;top:30px;width:680px;height:570px', wait: 1500 },
  'turing-patterns': { css: 'left:0;top:0;width:1200px;height:630px', wait: 7000, shade: true },
  'humanity-hourglass': { css: 'left:560px;top:0;width:640px;height:630px', wait: 2500 },
  'sixty-kilometres': { ready: `const i = document.querySelector('#sk-where'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 317); i.dispatchEvent(new Event('input', { bubbles: true }));`, pick: `((p) => { for (const e of p.children) if (e.tagName !== 'CANVAS') e.style.display = 'none'; return p; })(document.querySelector('article canvas').parentElement)`, css: 'left:0;top:0;width:1200px;height:630px', wait: 1200, shade: true },
  'sky-through-time': { ready: `[...document.querySelectorAll('article button')].find((b) => /^(In 100,000|100.000 év múlva)/.test(b.textContent)).click();`, pick: `((p) => { for (const e of p.children) if (e.tagName !== 'CANVAS') e.style.display = 'none'; return p; })(document.querySelector('article canvas').parentElement)`, css: 'left:560px;top:0;width:640px;height:630px', wait: 3500 },
  'ant-colony': { css: 'left:540px;top:125px;width:680px;height:381px', wait: 9000 },
};

// ---- minimal DevTools client -------------------------------------------------
const profile = mkdtempSync(join(tmpdir(), 'og-chrome-'));
const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((res, rej) => {
  let buf = '';
  proc.stderr.on('data', (d) => { buf += d; const m = buf.match(/ws:\/\/\S+/); if (m) res(m[0]); });
  proc.on('exit', () => rej(new Error(`Chrome exited: ${buf}`)));
});
const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0;
const pending = new Map();
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (!pending.has(m.id)) return;
  const { res, rej } = pending.get(m.id);
  pending.delete(m.id);
  if (m.error) rej(new Error(m.error.message)); else res(m.result);
};
const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
  pending.set(++id, { res, rej });
  ws.send(JSON.stringify({ id, method, params, sessionId }));
});
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const cdp = (method, params) => send(method, params, sessionId);
const run = async (expression) => {
  const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const viewport = (width, height, deviceScaleFactor = 1) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false });
const shot = async (format = 'jpeg', quality = 88) => (await cdp('Page.captureScreenshot', { format, quality: format === 'jpeg' ? quality : undefined })).data;
await cdp('Page.enable');
// Every page shot is in dark mode; about:blank has no storage, hence the try.
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('darkMode', 'true'); } catch {}" });

/** Loads the real page in dark mode and returns a screenshot without the site header. */
async function pageShot(lang, slug, width, height) {
  await viewport(width, height, 1.5);
  await cdp('Page.navigate', { url: `${base}${projectPath(lang, slug)}` });
  // h1 or main heading rendered = the lazy route has mounted
  for (let i = 0; i < 60 && !(await run(`!!document.querySelector('#root h1, #root h2') && !document.getElementById('ssr-fallback')`)); i++) await sleep(250);
  await run(`(() => { const s = document.createElement('style'); s.textContent = 'header.fixed, nav.fixed, #root > header, #root > nav, #root > div > header:first-child { visibility: hidden !important }'; document.head.append(s); })()`);
  if (PREPARE[slug]) await run(PREPARE[slug]);
  await sleep(slug === 'black-hole' ? 4000 : 1500);
  return `data:image/png;base64,${await shot('png')}`;
}

const CSS = `
  *{box-sizing:border-box;margin:0}
  body{width:1200px;height:630px;overflow:hidden;position:relative;background:#0b1120;color:#f1f5f9;font-family:Inter,system-ui,sans-serif}
  .txt{position:absolute;left:64px;top:64px;bottom:56px;width:540px;display:flex;flex-direction:column;z-index:2}
  .site{font-size:26px;font-weight:600;color:#cbd5e1}
  .site i{display:inline-block;width:14px;height:14px;border-radius:50%;background:var(--a);margin-right:14px}
  h1{margin:auto 0;font-size:var(--fs);line-height:1.1;font-weight:800;letter-spacing:-.025em;text-wrap:balance}
  .by{font-size:24px;line-height:1.35;color:#94a3b8}
  .win{position:absolute;left:640px;top:84px;width:700px;height:600px;border-radius:18px;overflow:hidden;border:1px solid #334155;background:#0f172a;box-shadow:0 30px 80px #000a}
  .win img{display:block;width:100%}
  .full{position:absolute;inset:0;width:1200px;height:630px;object-fit:cover}
  .shade{position:absolute;inset:0;background:linear-gradient(90deg,#030409f2 0,#030409b0 42%,#03040900 75%)}
  .draw{position:absolute;right:0;top:0;width:560px;height:630px;background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden}
  .draw img{height:600px}
  .icons{position:absolute;right:64px;top:115px;width:460px;display:grid;grid-template-columns:1fr 1fr;gap:16px}
  .icons div{background:#1e293b;padding:14px;border-radius:18px}
  .icons img{display:block;width:100%;height:100px;object-fit:contain;filter:invert(1)}
  .me{position:absolute;right:72px;top:135px;width:360px;height:360px;border-radius:50%;object-fit:cover;border:6px solid #1e293b}
`;

function card(lang, slug, title, art) {
  const len = title.length;
  const fs = len > 75 ? 44 : len > 50 ? 50 : len > 28 ? 58 : 68;
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8">
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=block">
    <style>${CSS}</style><body style="--a:${ACCENT[slug] || '#3b82f6'};--fs:${fs}px">${art}
    <div class="txt"><div class="site"><i></i>${SITE_URL.replace('https://', '')}</div><h1>${esc(title)}</h1>
    <div class="by">${esc(t[lang].myName)}${slug === 'home' ? '' : ` · ${esc(t[lang].navProjects)}`}</div></div></body></html>`;
}

async function art(lang, slug) {
  if (slug === 'home') return `<img class="me" src="${dataUrl('public/profile.webp', 'image/webp')}">`;
  if (slug === 'black-hole') {
    await pageShot(lang, slug, 1200, 900);
    // only the live view: hide the overlay text, frame the canvas
    await run(`(() => { const c = document.querySelector('canvas'), h = c.parentElement; for (const e of h.children) if (e !== c) e.style.display = 'none';
      h.style.cssText = 'position:fixed;inset:0;height:630px;width:1200px;z-index:99999;transform:none;background:#030409'; document.body.append(h); })()`);
    await viewport(1200, 630, 1.5);
    await sleep(2500);
    return `<img class="full" style="object-position:0 0;left:200px" src="data:image/png;base64,${await shot('png')}"><div class="shade"></div>`;
  }
  if (slug === 'traffic-jam') {
    // only the ring with its spiral
    await pageShot(lang, slug, 1200, 900);
    await run(`(() => { const d = document.querySelector('canvas').parentElement;
      d.style.cssText = 'position:fixed;left:624px;top:35px;width:560px;height:560px;z-index:99999;color:#f3f5fa';
      const b = document.createElement('div'); b.style.cssText = 'position:fixed;inset:0;z-index:99998;background:#0a0d14'; document.body.append(b, d); })()`);
    await viewport(1200, 630, 1.5);
    await sleep(1200);
    return `<img class="full" src="data:image/png;base64,${await shot('png')}">`;
  }
  if (slug === 'game-of-life') {
    // the field after its word has come alive, dimmed on the title's side
    await pageShot(lang, slug, 1200, 1100);
    await run(`(() => { const c = document.querySelector('canvas');
      c.style.cssText = 'position:fixed;inset:0;width:1200px;height:630px;z-index:99999'; document.body.append(c); })()`);
    await viewport(1200, 630, 1.5);
    await sleep(9000);
    return `<img class="full" src="data:image/png;base64,${await shot('png')}"><div class="shade" style="background:linear-gradient(90deg,#051318f5 0,#051318e0 45%,#05131800 80%)"></div>`;
  }
  if (LAB[slug]) {
    // only the picture of the lab page, beside the title or faded out under it
    const { ready, pick, css, wait, shade } = LAB[slug];
    await pageShot(lang, slug, 1200, 900);
    const bg = await run(`(() => { ${ready || ''}
      const bg = getComputedStyle(document.querySelector('article')).getPropertyValue('--bg').trim();
      const root = document.querySelector('article'), e = ${pick || "document.querySelector('article canvas')"};
      const b = document.createElement('div'); b.style.cssText = 'position:fixed;inset:0;z-index:99998;background:' + bg;
      root.append(b, e); e.style.cssText = 'position:fixed;max-width:none;margin:0;border-radius:0;z-index:99999;${css}';
      return bg; })()`);
    await viewport(1200, 630, 1.5);
    await sleep(wait);
    return `<img class="full" src="data:image/png;base64,${await shot('png')}">${shade ? `<div class="shade" style="background:linear-gradient(90deg,${bg} 0,${bg} 46%,${bg}00 70%)"></div>` : ''}`;
  }
  if (slug === 'clay-pot-bbq') {
    // the cover drawing of the V3 guide (no labels)
    return `<div class="draw"><img src="${dataUrl('scripts/assets/clay-pot-bbq-v3.png', 'image/png')}" style="height:560px"></div>`;
  }
  if (slug === 'weather') {
    // the app needs an API key, so show its icons instead of an error box
    const icons = ['clear', 'cloudy', 'rain', 'thunderstorm', 'snow', 'drizzle'];
    return `<div class="icons">${icons.map((n) => `<div><img src="${dataUrl(`public/weather_svg/${n}.svg`, 'image/svg+xml')}"></div>`).join('')}</div>`;
  }
  return `<div class="win"><img src="${await pageShot(lang, slug === 'projects' ? '' : slug, 1000, 860)}"></div>`;
}

mkdirSync(out, { recursive: true });
try {
  for (const slug of ['home', 'projects', ...Object.keys(projectPages)]) {
    if (only.length && !only.includes(slug)) continue;
    for (const lang of ['en', 'hu']) {
      const m = t[lang];
      const title = slug === 'home' ? m.heroHeadline : slug === 'projects' ? m.navProjects : m[projectPages[slug].titleKey];
      const html = card(lang, slug, title, await art(lang, slug));
      await viewport(1200, 630);
      await cdp('Page.navigate', { url: 'about:blank' });
      const { frameTree } = await cdp('Page.getFrameTree');
      await cdp('Page.setDocumentContent', { frameId: frameTree.frame.id, html });
      await sleep(300);
      await run('Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]).then(() => 1)');
      const file = resolve(out, `${lang}-${slug}.jpg`);
      const jpg = Buffer.from(await shot(), 'base64');
      writeFileSync(file, jpg);
      console.log(`[og] ${lang}-${slug}.jpg ${Math.round(jpg.length / 1000)} kB`);
    }
  }
} finally {
  await send('Browser.close').catch(() => {});
  await sleep(500);
  // Chrome may still hold a file for a moment; a leftover temp folder must not hide a real error
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch (e) { console.warn(`[og] temp folder left: ${e.path}`); }
}
process.exit(0);
