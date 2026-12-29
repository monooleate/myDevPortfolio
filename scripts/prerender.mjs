// Build-time prerender: emits per-language static HTML (/en, /hu, and every
// project page) with headings + meta + JSON-LD baked into the raw
// HTML, so AI and search crawlers see the content without executing JavaScript.
//
// Zero dependencies. Runs after `vite build` (see package.json "build").
// Reads the real i18n catalogs + config so the static copy can't drift
// from the React app.

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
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

const { SITE_URL, SITE_NAME, seoMeta, personLd, productsLd, projectPages, pageMeta, META_MAX, buildLdGraph, ogImagePath, OG_SIZE } = await import(
  pathToFileURL(resolve(root, 'src/config/seoContent.js')).href
);
const { projectPath, oldPaths } = await import(pathToFileURL(resolve(root, 'src/config/paths.js')).href);
const { errorDocument } = await import(pathToFileURL(resolve(root, 'src/errorPages/errorPage.js')).href);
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
// Every other tag (links whose href lives in the component) is dropped, keeping its text.
const escRich = (s) => escHtml(s)
  .replace(/&lt;(\/?)(b|sup|sub)&gt;/g, '<$1$2>')
  .replace(/&lt;\/?[a-z]+&gt;/g, '');
const stripRich = (s) => String(s).replace(/<\/?(b|sup|sub|a)>/g, '');

// Featured case studies shown in the static fallback (title + problem + outcome).
const FEATURED = [
  { t: 'projOperexTitle', p: 'projOperexProblem', o: 'projOperexOutcome', ld: 'https://operex.eu/#software' },
  { t: 'projCutoptimTitle', p: 'projCutoptimProblem', o: 'projCutoptimOutcome', ld: 'https://cutoptim.com/#software' },
  { t: 'projGrabitTitle', p: 'projGrabitProblem', o: 'projGrabitOutcome' },
  { t: 'business1Title', p: 'projSeotudasProblem', o: 'projSeotudasOutcome' },
];

// The address of a page: no page = home, 'projects' = the list, otherwise a project slug.
const pathOf = (lang, page) => (page ? projectPath(lang, page === 'projects' ? null : page) : `/${lang}/`);

// <head> SEO block of a page (see pathOf).
const metaSeen = new Map(); // every page needs its own title and description
function buildHead({ lang, page, title, description, keywords, ld }) {
  const path = pathOf(lang, page);
  for (const [kind, text] of Object.entries({ title, description })) {
    if (text.length >= META_MAX[kind]) throw new Error(`[prerender] ${kind} of ${path} has ${text.length} characters, must be under ${META_MAX[kind]}`);
    const other = metaSeen.get(text);
    if (other && other !== path) throw new Error(`[prerender] ${path} and ${other} have the same ${kind}`);
    metaSeen.set(text, path);
  }
  const url = `${SITE_URL}${path}`;
  // Homepage x-default is the language-detecting root; sub-pages default to EN
  // (matches public/sitemap.xml).
  const xDefault = `${SITE_URL}${pathOf('en', page)}`;
  const ogLocale = seoMeta[lang].ogLocale;
  const image = ogImagePath(lang, page || 'home');
  if (!existsSync(resolve(root, `public${image}`))) {
    throw new Error(`[prerender] missing share image public${image} (run "npm run og")`);
  }

  return [
    `<title>${escHtml(title)}</title>`,
    `<meta name="description" content="${escAttr(description)}" />`,
    keywords && `<meta name="keywords" content="${escAttr(keywords.join(','))}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<link rel="alternate" href="${SITE_URL}${pathOf('en', page)}" hreflang="en" />`,
    `<link rel="alternate" href="${SITE_URL}${pathOf('hu', page)}" hreflang="hu" />`,
    `<link rel="alternate" href="${xDefault}" hreflang="x-default" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${escAttr(title)}" />`,
    `<meta property="og:description" content="${escAttr(description)}" />`,
    `<meta property="og:site_name" content="${escAttr(SITE_NAME)}" />`,
    `<meta property="og:locale" content="${ogLocale}" />`,
    `<meta property="og:image" content="${SITE_URL}${image}" />`,
    `<meta property="og:image:width" content="${OG_SIZE.width}" />`,
    `<meta property="og:image:height" content="${OG_SIZE.height}" />`,
    `<meta property="og:image:alt" content="${escAttr(title)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escAttr(title)}" />`,
    `<meta name="twitter:description" content="${escAttr(description)}" />`,
    `<meta name="twitter:image" content="${SITE_URL}${image}" />`,
    `<script id="ld-json" type="application/ld+json">${jsonLdSafe(ld)}</script>`,
  ].filter(Boolean).join('\n    ');
}

function buildHomeHead(lang) {
  const m = seoMeta[lang];
  return buildHead({
    lang, title: m.title, description: m.description, keywords: m.keywords,
    ld: buildLdGraph(lang),
  });
}

function projectMeta(lang, slug) {
  const cfg = projectPages[slug];
  return {
    ...pageMeta(lang, slug, (id) => stripRich(messages[lang][id])),
    type: cfg?.ldType || (cfg ? 'WebPage' : 'CollectionPage'),
    about: cfg?.about,
  };
}

function buildProjectHead(lang, slug) {
  const m = projectMeta(lang, slug);
  return buildHead({
    lang, page: slug || 'projects', title: m.title, description: m.description,
    ld: buildLdGraph(lang, {
      url: `${SITE_URL}${projectPath(lang, slug)}`, name: m.title, description: m.description,
      type: m.type, about: m.about,
    }),
  });
}

// Static fallback for a project page: title, description, optional body
// copy, and real internal links (projects index ↔ project pages).
function buildProjectContent(lang, slug) {
  const t = messages[lang];
  const parts = [];
  parts.push(`<p class="eyebrow"><a href="${projectPath(lang)}" style="color:inherit">${escHtml(t.navProjects)}</a></p>`);

  if (!slug) {
    parts.push(`<h1>${escHtml(t.navProjects)}</h1>`);
    parts.push(`<p class="sub">${escHtml(t.portfolioIntro)}</p>`);
    for (const [s, cfg] of Object.entries(projectPages)) {
      parts.push(`<h3><a href="${projectPath(lang, s)}" style="color:inherit">${escRich(t[cfg.titleKey])}</a></h3>`);
      parts.push(`<p>${escRich(t[cfg.descKey])}</p>`);
    }
  } else {
    const cfg = projectPages[slug];
    parts.push(`<h1>${escRich(t[cfg.titleKey])}</h1>`);
    parts.push(`<p class="sub">${escRich(t[cfg.descKey])}</p>`);
    for (const [tag, key, href] of cfg.body || []) {
      const keys = Array.isArray(key) ? key : [key];
      for (const k of keys) {
        if (!(k in t)) throw new Error(`[prerender] missing i18n key "${k}" (${lang}) for project "${slug}"`);
      }
      if (tag === 'row') {
        // a table row flattened to one line: "<b>label</b>: cell | cell"
        const [label, ...cells] = keys.map((k) => escRich(t[k]));
        parts.push(`<p><b>${label}</b>: ${cells.join(' | ')}</p>`);
      } else if (tag === 'a') {
        parts.push(`<p><a href="${escAttr(href[lang] || href)}" style="color:#93c5fd">${escRich(t[key])}</a></p>`);
      } else {
        parts.push(`<${tag}>${escRich(t[key])}</${tag}>`);
      }
    }
  }
  parts.push(`<p><a href="/${lang}/" style="color:#93c5fd">${escHtml(t.myName)}</a></p>`);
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
    const product = productsLd.find((p) => p.id === f.ld);
    if (product) {
      const links = [product.url, ...(product.sameAs || [])];
      parts.push(`<p>${links.map((u) => `<a href="${escAttr(u)}" rel="noopener" style="color:#93c5fd">${escHtml(u.replace(/^https:\/\/(www\.)?/, ''))}</a>`).join(' · ')}</p>`);
    }
  }
  // Crawlable path into the project pages: non-JS crawlers (most AI bots)
  // only see this fallback, and the projects index links on to every page.
  parts.push(`<p><a href="${projectPath(lang)}" style="color:#93c5fd">${escHtml(t.navProjects)}</a></p>`);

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

// --- Emit per-language files + an English root (x-default) ---
// Every valid address has its own static HTML. Netlify serves those files
// first; anything else gets a real 404 (public/_redirects). So a new route
// must be prerendered here, or it will be a 404 when opened directly.
let count = 0;
for (const lang of ['en', 'hu']) {
  writePage(lang, render(template, lang, buildHomeHead(lang), buildContent(lang)));
  count++;
  for (const slug of [null, ...Object.keys(projectPages)]) {
    writePage(projectPath(lang, slug).slice(1), render(template, lang, buildProjectHead(lang, slug), buildProjectContent(lang, slug)));
    count++;
  }
}
// root "/" → English homepage
writeFileSync(templatePath, render(template, 'en', buildHomeHead('en'), buildContent('en')));

// --- Error pages: static, no React needed ---
for (const code of [404, 500]) {
  writeFileSync(resolve(dist, `${code}.html`), errorDocument(code, 'en', messages.en));
  writeFileSync(resolve(dist, `hu/${code}.html`), errorDocument(code, 'hu', messages.hu));
}

// --- Redirects from the old Hungarian addresses (Netlify matches with and without the last slash) ---
const redirectsFile = resolve(dist, '_redirects');
const redirects = readFileSync(redirectsFile, 'utf8');
const marker = '# <old-paths>';
if (!redirects.includes(marker)) throw new Error(`[prerender] "${marker}" is missing from public/_redirects`);
writeFileSync(redirectsFile, redirects.replace(marker, () => oldPaths().map(([from, to]) => `${from.slice(0, -1)}  ${to}  301`).join('\n')));

// --- llms.txt (llmstxt.org): a plain-text map of the site for AI assistants.
// Generated from the same config + i18n as the pages, so it cannot drift.
function buildLlmsTxt() {
  const t = messages.en;
  const one = (s) => stripRich(s).replace(/\s+/g, ' ').trim();
  const lines = [
    `# ${SITE_NAME}`,
    '',
    `> ${one(personLd.description.en)}`,
    '',
    `${one(t.hireMeText)}`,
    '',
    'The site is available in English (/en/) and Hungarian (/hu/); every page below has a Hungarian twin, linked from its <link rel="alternate" hreflang="hu">. All addresses: ' + `${SITE_URL}/sitemap.xml` + '',
    '',
    '## Main pages',
    '',
    `- [Home](${SITE_URL}/en/): ${one(seoMeta.en.description)}`,
    `- [Projects](${SITE_URL}${projectPath('en')}): ${one(t.portfolioIntro)}`,
    '',
    '## Products',
    '',
    ...productsLd.map((p) => `- [${p.name}](${p.url}): ${one(p.description.en)}`),
    '',
    '## Lab projects and write-ups',
    '',
    ...Object.entries(projectPages).map(([slug, cfg]) =>
      `- [${one(t[cfg.titleKey])}](${SITE_URL}${projectPath('en', slug)}): ${one(t[cfg.descKey])}`),
    '',
    '## Profiles',
    '',
    ...personLd.sameAs.map((url) => `- ${url}`),
    '',
  ];
  return lines.join('\n');
}
writeFileSync(resolve(dist, 'llms.txt'), buildLlmsTxt());

console.log(`[prerender] wrote dist/llms.txt, 404/500 pages, dist/index.html + ${count} per-language pages (home, projects index, ${Object.keys(projectPages).length} projects)`);
