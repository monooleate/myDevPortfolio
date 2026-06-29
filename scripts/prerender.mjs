// Build-time prerender: emits per-language static HTML (/en, /hu) with the
// positioning headings + meta + JSON-LD baked into the raw HTML, so AI and
// search crawlers see the message without executing JavaScript.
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

const { SITE_URL, seoMeta, personLd, serviceLd, colleaguesLd } = await import(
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

// Featured case studies shown in the static fallback (title + problem + outcome).
const FEATURED = [
  { t: 'projOperexTitle', p: 'projOperexProblem', o: 'projOperexOutcome' },
  { t: 'projCutoptimTitle', p: 'projCutoptimProblem', o: 'projCutoptimOutcome' },
  { t: 'projGrabitTitle', p: 'projGrabitProblem', o: 'projGrabitOutcome' },
  { t: 'projWondersheetsTitle', p: 'projWondersheetsProblem', o: 'projWondersheetsOutcome' },
  { t: 'business1Title', p: 'projSeotudasProblem', o: 'projSeotudasOutcome' },
];

function buildHead(lang) {
  const m = seoMeta[lang];
  const url = `${SITE_URL}/${lang}`;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        url: SITE_URL,
        name: 'János Mészáros — Industrial Software & Applied AI',
        description: personLd.description[lang],
        inLanguage: ['en', 'hu'],
      },
      {
        '@type': 'Person',
        '@id': `${SITE_URL}/#person`,
        name: personLd.name,
        url,
        jobTitle: personLd.jobTitle[lang],
        description: personLd.description[lang],
        knowsAbout: personLd.knowsAbout,
        sameAs: personLd.sameAs,
        knows: colleaguesLd.map((c) => ({ '@id': c.id })),
      },
      {
        '@type': 'Service',
        name: serviceLd.name[lang],
        description: serviceLd.description[lang],
        serviceType: serviceLd.serviceType,
        areaServed: serviceLd.areaServed,
        provider: { '@type': 'Person', name: personLd.name, url: SITE_URL },
      },
      ...colleaguesLd.map((c) => ({
        '@type': 'Person',
        '@id': c.id,
        name: c.name,
        url: c.url,
        jobTitle: c.jobTitle[lang],
        sameAs: c.sameAs,
      })),
    ],
  };

  return [
    `<title>${escHtml(m.title)}</title>`,
    `<meta name="description" content="${escAttr(m.description)}" />`,
    `<meta name="keywords" content="${escAttr(m.keywords.join(','))}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<link rel="alternate" href="${SITE_URL}/en" hreflang="en" />`,
    `<link rel="alternate" href="${SITE_URL}/hu" hreflang="hu" />`,
    `<link rel="alternate" href="${SITE_URL}/" hreflang="x-default" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${escAttr(m.title)}" />`,
    `<meta property="og:description" content="${escAttr(m.description)}" />`,
    `<meta property="og:site_name" content="János Mészáros — Industrial Software &amp; Applied AI" />`,
    `<meta property="og:locale" content="${m.ogLocale}" />`,
    `<meta property="og:image" content="${SITE_URL}/profile.webp" />`,
    `<meta property="og:image:width" content="400" />`,
    `<meta property="og:image:height" content="400" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escAttr(m.title)}" />`,
    `<meta name="twitter:description" content="${escAttr(m.description)}" />`,
    `<meta name="twitter:image" content="${SITE_URL}/profile.webp" />`,
    `<script id="ld-json" type="application/ld+json">${jsonLdSafe(ld)}</script>`,
  ].join('\n    ');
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

function render(template, lang) {
  return template
    .replace(/<html lang="[^"]*">/, `<html lang="${lang}">`)
    .replace(/<!--SEO-->[\s\S]*?<!--\/SEO-->/, `<!--SEO-->\n    ${buildHead(lang)}\n    <!--/SEO-->`)
    .replace(/<!--SSR-->[\s\S]*?<!--\/SSR-->/, `<!--SSR-->${buildContent(lang)}<!--/SSR-->`);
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
const enHtml = render(template, 'en');
const huHtml = render(template, 'hu');

mkdirSync(resolve(dist, 'en'), { recursive: true });
mkdirSync(resolve(dist, 'hu'), { recursive: true });
writeFileSync(resolve(dist, 'en/index.html'), enHtml);
writeFileSync(resolve(dist, 'hu/index.html'), huHtml);
writeFileSync(templatePath, enHtml); // root "/" and SPA fallback → English

console.log('[prerender] wrote dist/index.html, dist/en/index.html, dist/hu/index.html');
