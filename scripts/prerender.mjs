// Build-time prerender: emits per-language static HTML (/en, /hu, and every
// /:lang/projects/* page) with headings + meta + JSON-LD baked into the raw
// HTML, so AI and search crawlers see the content without executing JavaScript.
//
// Zero dependencies. Runs after `vite build` (see package.json "build").
// Reads the real i18n catalogs + config so the static copy can't drift
// from the React app.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const dist = resolve(root, 'dist');
const templatePath = resolve(dist, 'index.html');

// --- Load data (i18n + SEO meta + competencies) ---
const messages = {
  en: JSON.parse(readFileSync(resolve(root, 'src/lang/en.json'), 'utf8')),
  hu: JSON.parse(readFileSync(resolve(root, 'src/lang/hu.json'), 'utf8')),
};

const { SITE_URL, SITE_NAME, seoMeta, projectPages, buildLdGraph } = await import(
  pathToFileURL(resolve(root, 'src/config/seoContent.js')).href
);
const { competenciesEng, competenciesHun } = await import(
  pathToFileURL(resolve(root, 'src/config/personalConfig.js')).href
);
const competencies = { en: competenciesEng, hu: competenciesHun };

// Recommended people — rendered into the static fallback as real, followed
// links so crawlers see the endorsement (and the backlink) without running JS.
const colleagues = JSON.parse(
  readFileSync(resolve(root, 'src/assets/colleagues.json'), 'utf8'),
);

// --- Helpers ---
const escHtml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s) => escHtml(s).replace(/"/g, '&quot;');
const jsonLdSafe = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');
// i18n messages may carry react-intl rich-text tags (<b>, <sup>, <sub>):
// escape everything, then let exactly those tags through as real markup.
const escRich = (s) => escHtml(s).replace(/&lt;(\/?)(b|sup|sub)&gt;/g, '<$1$2>');
const stripRich = (s) => String(s).replace(/<\/?(b|sup|sub)>/g, '');

// Featured case studies shown in the static fallback (title + problem + outcome).
const FEATURED = [
  { t: 'projOperexTitle', p: 'projOperexProblem', o: 'projOperexOutcome' },
  { t: 'projCutoptimTitle', p: 'projCutoptimProblem', o: 'projCutoptimOutcome' },
  { t: 'projGrabitTitle', p: 'projGrabitProblem', o: 'projGrabitOutcome' },
  { t: 'business1Title', p: 'projSeotudasProblem', o: 'projSeotudasOutcome' },
];

// <head> SEO block. `path` is language-agnostic after the language segment
// ('' for the homepage, '/projects/x' for a sub-page).
function buildHead({ lang, path, title, description, keywords, ld }) {
  const url = `${SITE_URL}/${lang}${path}`;
  // Homepage x-default is the language-detecting root; sub-pages default to EN
  // (matches public/sitemap.xml).
  const xDefault = path ? `${SITE_URL}/en${path}` : `${SITE_URL}/`;
  const ogLocale = seoMeta[lang].ogLocale;

  return [
    `<title>${escHtml(title)}</title>`,
    `<meta name="description" content="${escAttr(description)}" />`,
    keywords && `<meta name="keywords" content="${escAttr(keywords.join(','))}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<link rel="alternate" href="${SITE_URL}/en${path}" hreflang="en" />`,
    `<link rel="alternate" href="${SITE_URL}/hu${path}" hreflang="hu" />`,
    `<link rel="alternate" href="${xDefault}" hreflang="x-default" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${escAttr(title)}" />`,
    `<meta property="og:description" content="${escAttr(description)}" />`,
    `<meta property="og:site_name" content="${escAttr(SITE_NAME)}" />`,
    `<meta property="og:locale" content="${ogLocale}" />`,
    `<meta property="og:image" content="${SITE_URL}/profile.webp" />`,
    `<meta property="og:image:width" content="400" />`,
    `<meta property="og:image:height" content="400" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escAttr(title)}" />`,
    `<meta name="twitter:description" content="${escAttr(description)}" />`,
    `<meta name="twitter:image" content="${SITE_URL}/profile.webp" />`,
    `<script id="ld-json" type="application/ld+json">${jsonLdSafe(ld)}</script>`,
  ].filter(Boolean).join('\n    ');
}

function buildHomeHead(lang) {
  const m = seoMeta[lang];
  return buildHead({
    lang, path: '', title: m.title, description: m.description, keywords: m.keywords,
    ld: buildLdGraph(lang),
  });
}

// Title format mirrors LayoutForProjects' ProjectsSEO: "<page> | <name>".
function projectMeta(lang, slug) {
  const t = messages[lang];
  if (!slug) {
    return { title: `${t.navProjects} | ${t.myName}`, description: t.portfolioIntro, type: 'CollectionPage' };
  }
  const cfg = projectPages[slug];
  return {
    title: `${stripRich(t[cfg.titleKey])} | ${t.myName}`,
    description: stripRich(t[cfg.descKey]),
    type: cfg.ldType || 'WebPage',
    about: cfg.about,
  };
}

function buildProjectHead(lang, slug) {
  const path = slug ? `/projects/${slug}` : '/projects';
  const m = projectMeta(lang, slug);
  return buildHead({
    lang, path, title: m.title, description: m.description,
    ld: buildLdGraph(lang, {
      url: `${SITE_URL}/${lang}${path}`, name: m.title, description: m.description,
      type: m.type, about: m.about,
    }),
  });
}

// Static fallback for a project page: title, description, optional body
// copy, and real internal links (projects index ↔ project pages).
function buildProjectContent(lang, slug) {
  const t = messages[lang];
  const parts = [];
  parts.push(`<p class="eyebrow"><a href="/${lang}/projects" style="color:inherit">${escHtml(t.navProjects)}</a></p>`);

  if (!slug) {
    parts.push(`<h1>${escHtml(t.navProjects)}</h1>`);
    parts.push(`<p class="sub">${escHtml(t.portfolioIntro)}</p>`);
    for (const [s, cfg] of Object.entries(projectPages)) {
      parts.push(`<h3><a href="/${lang}/projects/${s}" style="color:inherit">${escRich(t[cfg.titleKey])}</a></h3>`);
      parts.push(`<p>${escRich(t[cfg.descKey])}</p>`);
    }
  } else {
    const cfg = projectPages[slug];
    parts.push(`<h1>${escRich(t[cfg.titleKey])}</h1>`);
    parts.push(`<p class="sub">${escRich(t[cfg.descKey])}</p>`);
    for (const [tag, key] of cfg.body || []) {
      if (!(key in t)) throw new Error(`[prerender] missing i18n key "${key}" (${lang}) for project "${slug}"`);
      parts.push(`<${tag}>${escRich(t[key])}</${tag}>`);
    }
  }
  parts.push(`<p><a href="/${lang}" style="color:#93c5fd">${escHtml(t.myName)}</a></p>`);
  return `<div id="ssr-fallback"><div class="wrap">${parts.join('')}</div></div>`;
}

function buildContent(lang) {
  const t = messages[lang];
  const comps = competencies[lang];
  const parts = [];

  parts.push(`<p class="eyebrow">${escHtml(t.heroEyebrow)}</p>`);
  parts.push(`<h1>${escHtml(t.heroHeadline)}</h1>`);
  parts.push(`<p class="sub">${escHtml(t.heroSubline)}</p>`);
  parts.push(`<p class="sub">${escHtml(t.aboutMeDesc)}</p>`);

  parts.push(`<h2>${escHtml(t.credTitle)}</h2>`);
  parts.push(`<p>${escHtml(t.credIntro)}</p>`);
  for (const n of [1, 2, 3]) {
    parts.push(`<h3>${escHtml(t['credPoint' + n + 'Title'])}</h3>`);
    parts.push(`<p>${escHtml(t['credPoint' + n + 'Desc'])}</p>`);
  }

  parts.push(`<h2>${escHtml(t.resumeCompetencies)}</h2>`);
  for (const c of comps) {
    parts.push(`<h3>${escHtml(c.title)}</h3>`);
    parts.push(`<p>${escHtml(c.desc)}</p>`);
  }

  parts.push(`<h2>${escHtml(t.portfolio)}</h2>`);
  parts.push(`<p>${escHtml(t.portfolioIntro)}</p>`);
  for (const f of FEATURED) {
    parts.push(`<h3>${escHtml(t[f.t])}</h3>`);
    parts.push(`<p>${escHtml(t.csProblem)}: ${escHtml(t[f.p])}</p>`);
    parts.push(`<p>${escHtml(t.csOutcome)}: ${escHtml(t[f.o])}</p>`);
  }

  parts.push(`<h2>${escHtml(t.hireMeMain)}</h2>`);
  parts.push(`<p>${escHtml(t.hireMeText)}</p>`);

  parts.push(`<h2>${escHtml(t.colleaguesTitle)}</h2>`);
  parts.push(`<p>${escHtml(t.colleaguesIntro)}</p>`);
  for (const c of colleagues) {
    const name = lang === 'hu' ? c.nameHu : c.nameEn;
    const role = lang === 'hu' ? c.roleHu : c.roleEn;
    const desc = lang === 'hu' ? c.descHu : c.descEn;
    const href = (lang === 'hu' ? c.urlHu : c.urlEn) || c.url;
    parts.push(`<h3>${escHtml(name)}</h3>`);
    parts.push(`<p>${escHtml(role)}</p>`);
    parts.push(
      `<p>${escHtml(desc)} <a href="${escAttr(href)}" rel="noopener">${escHtml(name)}</a></p>`,
    );
  }

  parts.push(`<h2>${escHtml(t.contactMe)}</h2>`);
  parts.push(`<p>${escHtml(t.contactMeIntro)}</p>`);

  return `<div id="ssr-fallback"><div class="wrap">${parts.join('')}</div></div>`;
}

function render(template, lang, head, content) {
  // Function replacements: `$` in the content must not be read as a
  // replacement pattern.
  return template
    .replace(/<html lang="[^"]*">/, `<html lang="${lang}">`)
    .replace(/<!--SEO-->[\s\S]*?<!--\/SEO-->/, () => `<!--SEO-->\n    ${head}\n    <!--/SEO-->`)
    .replace(/<!--SSR-->[\s\S]*?<!--\/SSR-->/, () => `<!--SSR-->${content}<!--/SSR-->`);
}

function writePage(relDir, html) {
  mkdirSync(resolve(dist, relDir), { recursive: true });
  writeFileSync(resolve(dist, relDir, 'index.html'), html);
}

// --- Read template (built by Vite) and verify the markers survived the build ---
const template = readFileSync(templatePath, 'utf8');
for (const marker of ['<!--SEO-->', '<!--/SEO-->', '<!--SSR-->', '<!--/SSR-->']) {
  if (!template.includes(marker)) {
    console.error(
      `[prerender] ERROR: marker ${marker} is missing from dist/index.html ` +
      `(did the build strip HTML comments?). Aborting so the build fails loudly.`,
    );
    process.exit(1);
  }
}

// --- Emit per-language files + an English root (x-default / SPA fallback) ---
// Project pages get their own static HTML too; Netlify serves an existing
// file before the `/* /index.html 200` SPA fallback, so crawlers see each
// page's own title/canonical instead of the homepage's.
let count = 0;
for (const lang of ['en', 'hu']) {
  writePage(lang, render(template, lang, buildHomeHead(lang), buildContent(lang)));
  count++;
  for (const slug of [null, ...Object.keys(projectPages)]) {
    const dir = slug ? `${lang}/projects/${slug}` : `${lang}/projects`;
    writePage(dir, render(template, lang, buildProjectHead(lang, slug), buildProjectContent(lang, slug)));
    count++;
  }
}
// root "/" and SPA fallback → English homepage
writeFileSync(templatePath, render(template, 'en', buildHomeHead('en'), buildContent('en')));

console.log(`[prerender] wrote dist/index.html + ${count} per-language pages (home, projects index, ${Object.keys(projectPages).length} projects)`);
