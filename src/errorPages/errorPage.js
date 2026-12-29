// The 404 and 500 pages, as plain HTML + CSS strings.
//
// One source for both uses, so they cannot drift apart:
//   - scripts/prerender.mjs writes static, JS-free files from it
//     (dist/404.html, dist/hu/404.html, dist/500.html, dist/hu/500.html)
//   - src/components/ErrorPage.jsx shows it for errors inside the React app
//
// No dependencies (paths.js only knows addresses), no images: an error page must not have anything left that
// can fail. Texts: err* keys in src/lang/*.json.
//
// Theme: class "dark" or "light" on <html> (the visitor's saved choice, see
// applySavedTheme), otherwise the system setting. Works without JavaScript too.

import { projectPath } from '../config/paths.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const themed = (selector, light, dark) =>
  `${selector}{${light}}html.dark ${selector}{${dark}}@media(prefers-color-scheme:dark){html:not(.light) ${selector}{${dark}}}`;

/** Puts the saved choice on <html>. Inlined into the static pages, so it must stand alone. */
export function applySavedTheme() {
  try {
    const saved = localStorage.getItem('darkMode');
    if (saved === null) return;
    document.documentElement.classList.toggle('dark', saved === 'true');
    document.documentElement.classList.toggle('light', saved !== 'true');
  } catch { /* no storage: the system setting decides */ }
}

export const errorCss = `
${themed('.err', '--bg:#eef3ff;--ink:#0b1430;--soft:#47536f;--line:#8291b5;--hot:#1d4ed8;--on-hot:#fff;--hot-over:#0b1430;--rim:#3b6fe0;--glow:#3b6fe066;--disk:#dbe6ff,#7ea6f7 18%,#1d4ed8 27%,#5b8def 38%,#c3d5fd 58%,#dbe6ff 72%,#86a9f5 88%,#dbe6ff;--stars:0',
    '--bg:#05070f;--ink:#eef3ff;--soft:#b4c0dc;--line:#46557c;--hot:#8db8ff;--on-hot:#05070f;--hot-over:#eef3ff;--rim:#dbe8ff;--glow:#8db8ff80;--disk:#0b1430,#8db8ff 18%,#fff 27%,#5b8def 38%,#16245a 58%,#0b1430 72%,#24408f 88%,#0b1430;--stars:1')}
${themed('.err-500', '--bg:#ffd9b8;--foam:#fff;--ink:#2a1610;--soft:#6b4636;--line:#b98a70;--rule:#e3bda3;--hot:#a8400f;--on-hot:#fff;--hot-over:#2a1610;--glass:#4a2a1e;--face:#fff6ee;--time:#a8400f',
    '--bg:#140b08;--foam:#fff3e3;--ink:#eef3ff;--soft:#e0c9bb;--line:#7a5240;--rule:#5b3a2a;--hot:#ffb454;--on-hot:#05070f;--hot-over:#eef3ff;--glass:#f6e6dc;--face:#140b08;--time:#ffb454')}
.err{position:relative;isolation:isolate;min-height:100vh;min-height:100svh;overflow:hidden;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;gap:32px 48px;padding:clamp(24px,5vw,72px);background:var(--bg);color:var(--ink);font-family:Inter,system-ui,-apple-system,sans-serif;font-size:17px;line-height:1.6;-webkit-font-smoothing:antialiased}
.err *{box-sizing:border-box}
.err h1{margin:0 0 20px;font-size:clamp(30px,4.1vw,54px);line-height:1.04;font-weight:800;letter-spacing:-.03em;text-wrap:balance}
.err p{margin:0;max-width:46ch;color:var(--soft)}
.err .code{margin-bottom:14px;font-weight:600;color:var(--ink)}
.err .links{display:flex;flex-wrap:wrap;gap:12px;margin-top:32px}
.err .links a,.err .links button{display:inline-flex;align-items:center;min-height:46px;padding:0 22px;border-radius:23px;border:1px solid var(--line);background:none;color:var(--ink);font:inherit;font-weight:600;text-decoration:none;cursor:pointer;transition:border-color .2s,background-color .2s}
.err .links a:hover,.err .links button:hover{border-color:var(--ink)}
.err .links .main{background:var(--hot);border-color:var(--hot);color:var(--on-hot)}
.err .links .main:hover{background:var(--hot-over);border-color:var(--hot-over)}
.err :focus-visible{outline:2px solid var(--ink);outline-offset:3px}
.err .art{position:relative;width:100%;max-width:560px;aspect-ratio:1;margin:auto}

/* 404: the digits spiral into a black hole */
.err-404::before{content:"";position:absolute;inset:0;z-index:-1;opacity:var(--stars);background-image:radial-gradient(1px 1px at 12% 18%,#fff,#0000),radial-gradient(1px 1px at 28% 72%,#cfe0ff,#0000),radial-gradient(1.5px 1.5px at 44% 36%,#fff,#0000),radial-gradient(1px 1px at 63% 12%,#ffe3c2,#0000),radial-gradient(1px 1px at 78% 58%,#fff,#0000),radial-gradient(1.5px 1.5px at 91% 27%,#cfe0ff,#0000),radial-gradient(1px 1px at 8% 91%,#fff,#0000),radial-gradient(1px 1px at 55% 88%,#ffe3c2,#0000);background-size:520px 520px}
.err .disk{position:absolute;inset:4%;border-radius:50%;background:conic-gradient(from 200deg,var(--disk));-webkit-mask:radial-gradient(closest-side,#0000 40%,#000 47%,#0009 66%,#0000 98%);mask:radial-gradient(closest-side,#0000 40%,#000 47%,#0009 66%,#0000 98%);animation:err-spin 14s linear infinite}
.err .hole{position:absolute;inset:31%;border-radius:50%;background:#000;box-shadow:0 0 0 2px var(--rim),0 0 34px 6px var(--glow)}
.err .fall{position:absolute;inset:0;animation:err-fall 7s cubic-bezier(.5,0,.85,.45) infinite}
.err .fall b{position:absolute;left:50%;top:50%;font-size:clamp(76px,12vw,150px);line-height:1;font-weight:800;letter-spacing:-.04em;color:var(--ink);transform:translate(-50%,-50%) translateY(calc(var(--r)*-1))}
.err .fall{--r:min(36vw,215px)}
.err .fall:nth-of-type(2){animation-delay:-2.33s}
.err .fall:nth-of-type(3){animation-delay:-4.66s}
.err .seen{margin-top:20px;font-size:15px}
.err .seen code{font-family:ui-monospace,Consolas,monospace;color:var(--ink);overflow-wrap:anywhere}
.err .seen:has(code:empty){display:none}
@keyframes err-spin{to{transform:rotate(-360deg)}}
@keyframes err-fall{0%{transform:rotate(60deg) scale(1);opacity:0}12%{opacity:1}80%{opacity:1}100%{transform:rotate(-400deg) scale(.04);opacity:0}}

/* 500: the reactor foams over */
.err .glass{stroke:var(--glass)}
.err .face{fill:var(--face);stroke:var(--glass)}
.err .dial{stroke:var(--rule)}
.err .hand{stroke:var(--time)}
.err .hub{fill:var(--glass)}
.err .flask{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.err .foam circle{animation:err-foam 3.2s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
.err .foam circle:nth-child(3n){animation-delay:-1.1s}
.err .foam circle:nth-child(3n+1){animation-delay:-2.2s}
.err .bub{animation:err-bub 2.6s linear infinite}
.err .bub:nth-child(2n){animation-duration:3.4s;animation-delay:-1.2s}
.err .bub:nth-child(3n){animation-duration:2.1s;animation-delay:-.7s}
.err .drip{animation:err-drip 3.6s ease-in infinite}
.err .needle{transform-origin:0 0;animation:err-needle .28s ease-in-out infinite alternate}
.err .log{margin:26px 0 0;padding:0;list-style:none;max-width:46ch;border-top:1px solid var(--rule)}
.err .log li{display:flex;gap:16px;padding:8px 0;border-bottom:1px solid var(--rule);font-size:15px;color:var(--ink)}
.err .log time{flex:none;font-variant-numeric:tabular-nums;color:var(--time)}
@keyframes err-foam{50%{transform:scale(1.14) translateY(-3px)}}
@keyframes err-bub{0%{transform:translateY(0);opacity:0}15%{opacity:.9}100%{transform:translateY(-130px);opacity:0}}
@keyframes err-drip{0%{transform:translateY(0);opacity:1}80%{opacity:1}100%{transform:translateY(150px);opacity:0}}
@keyframes err-needle{from{transform:rotate(38deg)}to{transform:rotate(52deg)}}

@media (max-width:820px){.err{grid-template-columns:minmax(0,1fr);align-content:center;gap:8px}.err .art{max-width:min(300px,68vw);order:-1}.err .fall{--r:min(25vw,112px)}.err .fall b{font-size:72px}}
@media (prefers-reduced-motion:reduce){.err *{animation:none!important;transition:none!important}.err .fall:nth-of-type(1){transform:rotate(-62deg)}.err .fall:nth-of-type(2){transform:rotate(0) scale(.9)}.err .fall:nth-of-type(3){transform:rotate(62deg) scale(.8)}}
`;

const hole = `<div class="art" aria-hidden="true"><div class="disk"></div><span class="fall"><b>4</b></span><span class="fall"><b>0</b></span><span class="fall"><b>4</b></span><div class="hole"></div></div>`;

// An Erlenmeyer flask boiling over; "500" is the label on the glass.
const flask = `<div class="art" aria-hidden="true"><svg class="flask" viewBox="0 0 400 400">
<defs><clipPath id="err-glass"><path d="M172 118V190L88 338Q78 362 104 362H296Q322 362 312 338L228 190V118Z"/></clipPath></defs>
<g clip-path="url(#err-glass)"><rect x="60" y="205" width="280" height="170" fill="#e2622b"/><rect x="60" y="205" width="280" height="14" fill="#ffb454"/>
<g fill="#ffd9a0"><circle class="bub" cx="140" cy="350" r="8"/><circle class="bub" cx="176" cy="356" r="5"/><circle class="bub" cx="214" cy="348" r="10"/><circle class="bub" cx="248" cy="354" r="6"/><circle class="bub" cx="274" cy="350" r="8"/><circle class="bub" cx="196" cy="352" r="4"/></g>
<rect x="172" y="100" width="56" height="110" style="fill:var(--foam)"/></g>
<path d="M172 112V190L88 338Q78 362 104 362H296Q322 362 312 338L228 190V112" fill="none" class="glass" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
<g class="foam" style="fill:var(--foam)"><circle cx="150" cy="112" r="24"/><circle cx="250" cy="112" r="25"/><circle cx="200" cy="106" r="34"/><circle cx="172" cy="82" r="27"/><circle cx="228" cy="80" r="29"/><circle cx="200" cy="58" r="26"/><circle cx="134" cy="136" r="16"/><circle cx="268" cy="138" r="17"/></g>
<g style="fill:var(--foam)"><path class="drip" d="M136 158q9 16 0 22q-9-6 0-22z"/><path class="drip" style="animation-delay:-1.9s" d="M266 162q10 18 0 25q-10-7 0-25z"/></g>
<text x="200" y="318" text-anchor="middle" font-size="76" font-weight="800" letter-spacing="-3" fill="#140b08">500</text>
<g transform="translate(338 96)"><circle r="42" class="face" stroke-width="6"/><path d="M-27 13A30 30 0 0 1 13-27" fill="none" class="dial" stroke-width="7"/><path d="M13-27A30 30 0 0 1 27 13" fill="none" stroke="#e2622b" stroke-width="7"/><path class="needle hand" d="M0 0L0-30" stroke-width="5" stroke-linecap="round"/><circle r="5" class="hub"/></g>
</svg></div>`;

/**
 * @param {404|500} code
 * @param {'en'|'hu'} lang
 * @param {Record<string,string>} t  messages of that language
 * @param {string} [path]            requested address, shown on the 404
 */
export function errorHtml(code, lang, t, path = '') {
  const home = `/${lang}/`;
  if (code === 404) {
    return `<main class="err err-404"><div><p class="code">${esc(t.err404Code)}</p><h1>${esc(t.err404Title)}</h1><p>${esc(t.err404Text)}</p>`
      + `<p class="seen">${esc(t.err404Seen)} <code id="err-path">${esc(path)}</code></p>`
      + `<div class="links"><a class="main" href="${home}">${esc(t.err404Home)}</a><a href="${projectPath(lang)}">${esc(t.navProjects)}</a><a href="${projectPath(lang, 'black-hole')}">${esc(t.err404Hole)}</a></div></div>${hole}</main>`;
  }
  const log = [1, 2, 3, 4].map((n) => `<li><time>03:1${n + 3}</time><span>${esc(t[`err500Log${n}`])}</span></li>`).join('');
  // An empty href reloads the current address, also without JavaScript.
  return `<main class="err err-500"><div><p class="code">${esc(t.err500Code)}</p><h1>${esc(t.err500Title)}</h1><p>${esc(t.err500Text)}</p>`
    + `<ol class="log" aria-label="${esc(t.err500LogTitle)}">${log}</ol>`
    + `<div class="links"><a class="main" href="">${esc(t.err500Reload)}</a><a href="${home}">${esc(t.err500Home)}</a></div></div>${flask}</main>`;
}

/** A complete static document around errorHtml. */
export function errorDocument(code, lang, t) {
  const title = `${code === 404 ? t.err404Code : t.err500Code} | ${t.myName}`;
  const showPath = code === 404
    ? '<script>try{document.getElementById("err-path").textContent=decodeURI(location.pathname)}catch(e){}</script>' : '';
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" />
<title>${esc(title)}</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap" />
<script>(${applySavedTheme})()</script>
<style>body{margin:0}${errorCss}</style>
</head>
<body>${errorHtml(code, lang, t)}${showPath}</body>
</html>
`;
}
