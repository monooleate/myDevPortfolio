// Single source of truth for SEO meta + structured data, per language.
//
// Imported by the runtime <SEO> component (src/components/SEO.jsx),
// MyDevPortfolio.jsx, AND the build-time prerender script
// (scripts/prerender.mjs) so the static (crawlable) meta and the
// client-rendered meta can never drift apart.

export const SITE_URL = 'https://jmeszaros.dev';
export const SITE_NAME = 'János Mészáros — Industrial Software & Applied AI';

// Per-language <title> / <meta description> / keywords.
export const seoMeta = {
  en: {
    title: 'János Mészáros — Industrial Software & Applied AI Engineer',
    description:
      'Chemical engineer with hands-on chemical-industry experience who builds full-stack software, production AI automation (RAG & agentic systems) and AI-era technical SEO for industrial and B2B clients.',
    keywords: [
      'industrial software',
      'applied AI',
      'RAG',
      'agentic AI',
      'AI automation',
      'on-prem software',
      'self-hosted software',
      'chemical engineering',
      'chemical industry',
      'industrial automation',
      'technical SEO',
      'AI search optimization',
      'B2B digitalization',
      'full-stack developer',
    ],
    ogLocale: 'en_US',
  },
  hu: {
    title: 'Mészáros János — Ipari szoftver és alkalmazott AI mérnök',
    description:
      'Okleveles vegyészmérnök vegyipari tapasztalattal, aki full-stack szoftvert, éles AI-automatizálást (RAG és ágens rendszerek) és AI-korszakbeli technikai SEO-t épít ipari és B2B ügyfeleknek.',
    keywords: [
      'ipari szoftver',
      'alkalmazott AI',
      'RAG',
      'ágens AI',
      'AI automatizálás',
      'on-prem szoftver',
      'saját üzemeltetésű szoftver',
      'vegyészmérnök',
      'vegyipar',
      'ipari automatizálás',
      'technikai SEO',
      'AI keresés optimalizálás',
      'B2B digitalizáció',
      'full-stack fejlesztő',
    ],
    ogLocale: 'hu_HU',
  },
};

// schema.org Person, reframed around the rare intersection.
export const personLd = {
  name: 'János Mészáros',
  jobTitle: {
    en: 'Industrial Software & Applied AI Engineer',
    hu: 'Ipari szoftver és alkalmazott AI mérnök',
  },
  description: {
    en: 'MSc chemical engineer with hands-on chemical-industry experience who builds full-stack software, production AI automation (RAG and agentic systems) and AI-era technical SEO for industrial and B2B clients.',
    hu: 'Okleveles vegyészmérnök vegyipari tapasztalattal, aki full-stack szoftvert, éles AI-automatizálást (RAG és ágens rendszerek) és AI-korszakbeli technikai SEO-t épít ipari és B2B ügyfeleknek.',
  },
  knowsAbout: [
    'Chemical engineering',
    'Chemical industry operations',
    'Chemical process technology',
    'Full-stack development',
    'React',
    'Node.js',
    'Applied AI',
    'Retrieval-augmented generation',
    'Agentic AI systems',
    'On-premise software architecture',
    'Offline-first software',
    'Technical SEO',
    'Generative engine optimization',
    'B2B digitalization',
  ],
  sameAs: [
    'https://github.com/monooleate',
    'https://www.linkedin.com/in/janosmeszaros1/',
  ],
};

// schema.org — people publicly recommended on the site. Each becomes its own
// Person node, and is referenced from the main Person via `knows`, so the
// endorsement is machine-readable (entity + relationship), not just a link.
export const colleaguesLd = [
  {
    id: 'https://rekaerdei.com/#person',
    name: 'Réka Mészáros-Erdei',
    url: 'https://rekaerdei.com',
    jobTitle: {
      en: 'IT Business Consultant',
      hu: 'IT üzleti tanácsadó',
    },
    sameAs: [
      'https://rekaerdei.com',
      'https://www.linkedin.com/in/reka-meszaros-erdei-696769a6/',
    ],
  },
];

// schema.org Service — the single high-value offer (industrial/B2B digitalization).
export const serviceLd = {
  name: {
    en: 'Industrial & B2B digitalization consulting',
    hu: 'Ipari és B2B digitalizációs tanácsadás',
  },
  description: {
    en: 'Consulting and product delivery that turns industrial and B2B operations into software and applied AI — from on-prem shift tooling to RAG/agentic automation — led by a chemical engineer with hands-on chemical-industry experience.',
    hu: 'Tanácsadás és termékfejlesztés, amely ipari és B2B működést alakít szoftverré és alkalmazott AI-vá — on-prem üzemi eszközöktől a RAG/ágens automatizálásig — vegyipari tapasztalattal rendelkező vegyészmérnök vezetésével.',
  },
  serviceType: 'Industrial digitalization consulting',
  areaServed: 'EU',
};

// schema.org SoftwareApplication — the live products, each linked to the
// Person via `creator`, so the portfolio → product relationship is
// machine-readable. Homepage graph only. No prices: they change and live on
// the products' own sites.
export const productsLd = [
  {
    id: 'https://operex.eu/#software',
    name: 'OPEREX',
    url: 'https://operex.eu',
    applicationCategory: 'BusinessApplication',
    description: {
      en: 'Modular operational excellence platform for shift-based industrial sites: shift log, permit-to-work, operations analytics, EHS and training, plus a shift-scheduling API. EU data residency.',
      hu: 'Moduláris működési kiválósági platform műszakos üzemű ipari telephelyeknek: műszaknapló, munkavégzési engedély, üzemeltetési analitika, EBK és képzés, valamint műszakvezénylő API. EU-s adattárolás.',
    },
    sameAs: ['https://www.linkedin.com/company/operex-eu', 'https://www.youtube.com/@operexeu'],
  },
  {
    id: 'https://cutoptim.com/#software',
    name: 'CutOptim',
    url: 'https://cutoptim.com',
    applicationCategory: 'BusinessApplication',
    description: {
      en: 'Cutting optimizer for 2D sheet, 1D linear and timber stock, with true-shape nesting, an Engine API, official TypeScript, Python and PHP SDKs, and an MCP server for AI assistants.',
      hu: 'Szabásoptimalizáló 2D lap-, 1D szál- és faanyaghoz, valódi alakos nestinggel, Engine API-val, hivatalos TypeScript, Python és PHP SDK-kal, valamint MCP-szerverrel AI-asszisztensekhez.',
    },
    sameAs: ['https://www.linkedin.com/company/cutoptim', 'https://www.youtube.com/@CutOptim', 'https://github.com/cutoptim'],
  },
  {
    id: 'https://joboptim.com/#software',
    name: 'JobOptim',
    url: 'https://joboptim.com',
    applicationCategory: 'BusinessApplication',
    description: {
      en: 'Online work log for contractors: snap photos and dictate on-site, entries compile into a report, and the client follows progress via a link or QR code. From the makers of CutOptim.',
      hu: 'Online munkanapló kivitelezőknek: fotózz és diktálj a munkán, a bejegyzésekből riport áll össze, a megrendelő linken vagy QR-kóddal követi a haladást. A CutOptim készítőitől.',
    },
  },
  {
    id: 'https://grabtheslot.com/#software',
    name: 'GrabTheSlot',
    url: 'https://grabtheslot.com',
    applicationCategory: 'BusinessApplication',
    description: {
      en: 'Online appointment booking with calendar, automated reminders and customer management for service businesses.',
      hu: 'Online időpontfoglaló naptárral, automatikus emlékeztetőkkel és ügyfélkezeléssel szolgáltató vállalkozásoknak.',
    },
  },
  {
    id: 'https://trackwell.eu/#software',
    name: 'Trackwell',
    url: 'https://trackwell.eu',
    applicationCategory: 'HealthApplication',
    description: {
      en: 'Multilingual EU health-tracker platform, starting with a migraine tracker.',
      hu: 'Többnyelvű EU-s egészségkövető platform, elsőként migrénnaplóval.',
    },
  },
];

// Clay pot BBQ build guides (public/downloads). Built by the cserep-bbq repo,
// one PDF per version and language.
export const bbqGuides = {
  v3: { en: '/downloads/clay-pot-bbq-v3-build-guide.pdf', hu: '/downloads/agyagcserep-bbq-v3-epitesi-utmutato.pdf' },
  v2: { en: '/downloads/clay-pot-bbq-v2-build-guide.pdf', hu: '/downloads/agyagcserep-bbq-v2-epitesi-utmutato.pdf' },
};

// Social share image (1200×630), one per page and language. `path` is the part
// after the language: '' (home), '/projects', '/projects/<slug>'. The files
// are made by scripts/og-images.mjs (`npm run og`); the prerender fails if one
// is missing.
export const OG_SIZE = { width: 1200, height: 630 };
export function ogImagePath(lang, path = '') {
  const slug = path.split('/').filter(Boolean).pop() || 'home';
  return `/og/${lang === 'hu' ? 'hu' : 'en'}-${slug}.jpg`;
}

// Project sub-pages under /:lang/projects/<slug>. Used by LayoutForProjects
// (runtime <title>/description) AND scripts/prerender.mjs (static HTML per
// project, so non-JS crawlers don't get the homepage's canonical). Adding a
// project? Add it here, or the page ships with duplicate homepage metadata.
//   titleKey / descKey: i18n keys for <title> and meta description
//   ldType / about:     optional schema.org page type + topics
//   body:               optional entries for the static fallback:
//                         [tag, i18nKey]            e.g. ['p', 'gtStep1']
//                         ['row', [key, key, ...]]  a table row as one line
//                         ['a', i18nKey, href]      a crawlable link (downloads);
//                                                   href may be { en, hu }
export const projectPages = {
  // descKey is the meta description: use the portfolio card copy, which
  // describes the page, not a UI hint such as an input placeholder.
  pathfinder: { titleKey: 'mazeTitle',    descKey: 'portfolio2Intro', body: [['p', 'mazeBfsDesc']] },
  weather:    { titleKey: 'weatherTitle', descKey: 'portfolio3Intro', body: [['p', 'weatherAbout']] },
  markdown:   { titleKey: 'mdTitle',      descKey: 'portfolio4Intro', body: [['p', 'mdAbout']] },
  colors:     { titleKey: 'colorTitle',   descKey: 'portfolio5Intro' },
  calculator: { titleKey: 'calcTitle',    descKey: 'portfolio6Intro' },
  pomodoro:   { titleKey: 'pomoTitle',    descKey: 'portfolio7Intro' },
  molecular:  { titleKey: 'molTitle',     descKey: 'portfolio8Intro' },
  'group-testing': {
    titleKey: 'gtTitle',
    descKey: 'gtSubtitle',
    ldType: ['WebPage', 'LearningResource'],
    about: ['Group testing', 'Information theory', 'Binary numeral system', 'Pooled testing'],
    body: [
      ['h2', 'gtPuzzleTitle'], ['p', 'gtPuzzleText'], ['p', 'gtPuzzleAnswer'],
      ['h2', 'gtSolutionTitle'], ['p', 'gtStep1'], ['p', 'gtStep2'], ['p', 'gtStep3'], ['p', 'gtStep4'],
      ['p', 'gtSolutionFormula'],
      ['h3', 'gtOptimalTitle'], ['p', 'gtOptimalText'], ['p', 'gtOptimalFormula'], ['p', 'gtOptimalText2'],
      ['h2', 'gtConceptsTitle'],
      ['h3', 'gtConceptGroupTitle'], ['p', 'gtConceptGroupText'],
      ['h3', 'gtConceptAdaptiveTitle'], ['p', 'gtConceptAdaptiveText'],
      ['h3', 'gtConceptDorfmanTitle'], ['p', 'gtConceptDorfmanText'],
      ['h2', 'gtExtTitle'],
      ['h3', 'gtExtRoundsTitle'], ['p', 'gtExtRoundsText'],
      ['h3', 'gtExtMultiTitle'], ['p', 'gtExtMultiText'],
      ['h3', 'gtExtPoolTitle'], ['p', 'gtExtPoolText'], ['p', 'gtPoolFormula'], ['p', 'gtExtPoolText2'],
    ],
  },
  'black-hole': {
    titleKey: 'bhTitle',
    descKey: 'bhSubtitle',
    ldType: ['WebPage', 'LearningResource'],
    about: ['Kerr black hole', 'Gravitational lensing', 'Ray tracing', 'General relativity', 'Accretion disk'],
    body: [
      ['p', 'bhLead'],
      ['h2', 'bhAboutTitle'], ['p', 'bhAboutText1'], ['p', 'bhAboutText2'],
      ['h2', 'bhGuideTitle'],
      ['p', 'bhGuideSpin'], ['p', 'bhGuideTilt'], ['p', 'bhGuideDist'], ['p', 'bhGuideTemp'],
      ['p', 'bhGuideBend'], ['p', 'bhGuideShift'], ['p', 'bhGuideGrid'], ['p', 'bhGuideMove'],
      ['h2', 'bhRaysTitle'], ['p', 'bhRaysText1'], ['p', 'bhRaysText2'], ['p', 'bhRaysText3'],
      ['h2', 'bhMathTitle'], ['p', 'bhEq1Text'], ['p', 'bhEq2Text'], ['p', 'bhEq3Text'], ['p', 'bhMathNote'],
      ['h2', 'bhRenderTitle'],
      ['p', 'bhRender1'], ['p', 'bhRender2'], ['p', 'bhRender3'], ['p', 'bhRender4'], ['p', 'bhRender5'],
      ['h2', 'bhPaperTitle'], ['p', 'bhPaperCite'], ['p', 'bhPaperIndependent'],
      ['h2', 'bhSimpleTitle'], ['p', 'bhSimpleText1'], ['p', 'bhSimpleText2'],
    ],
  },
  'traffic-jam': {
    titleKey: 'tjTitle',
    descKey: 'tjSubtitle',
    ldType: ['WebPage', 'LearningResource'],
    about: ['Traffic flow', 'Phantom traffic jam', 'Intelligent driver model', 'Traffic wave', 'Linear stability', 'Car-following model'],
    body: [
      ['p', 'tjLead'], ['p', 'tjExpNone'],
      ['h2', 'tjExpTitle'],
      ['h3', 'tjExp1'], ['p', 'tjExp1Text'], ['h3', 'tjExp2'], ['p', 'tjExp2Text'], ['h3', 'tjExp3'], ['p', 'tjExp3Text'],
      ['h2', 'tjAboutTitle'], ['p', 'tjAboutText1'], ['p', 'tjAboutText2'], ['p', 'tjAboutText3'],
      ['h2', 'tjGuideTitle'],
      ['p', 'tjGuideCars'], ['p', 'tjGuideWish'], ['p', 'tjGuideHeadway'], ['p', 'tjGuideAccel'], ['p', 'tjGuideTap'], ['p', 'tjGuideSmart'],
      ['h2', 'tjPathsTitle'], ['p', 'tjPathsText1'], ['p', 'tjPathsText2'],
      ['h2', 'tjMapTitle'], ['p', 'tjMapText1'], ['p', 'tjMapText2'], ['p', 'tjMapText3'],
      ['h2', 'tjMathTitle'], ['p', 'tjEq1Text'], ['p', 'tjEq2Text'], ['p', 'tjEq3Text'], ['p', 'tjMathNote'],
      ['h2', 'tjModelsTitle'], ['p', 'tjModelsText'],
      ['h3', 'tjModel1'], ['p', 'tjModel1Text'], ['h3', 'tjModel2'], ['p', 'tjModel2Text'],
      ['h3', 'tjModel3'], ['p', 'tjModel3Text'], ['h3', 'tjModel4'], ['p', 'tjModel4Text'],
      ['h2', 'tjRealTitle'], ['p', 'tjReal1'], ['p', 'tjReal2'], ['p', 'tjReal3'],
      ['h2', 'tjSimpleTitle'], ['p', 'tjSimple1'], ['p', 'tjSimple2'], ['p', 'tjSimple3'],
    ],
  },
  'game-of-life': {
    titleKey: 'glTitle',
    descKey: 'glSubtitle',
    ldType: ['WebPage', 'LearningResource'],
    about: ["Conway's Game of Life", 'Cellular automaton', 'Glider', 'Emergence', 'Turing completeness', 'John Horton Conway'],
    body: [
      ['p', 'glLead'],
      ['h2', 'glFourTitle'], ['p', 'glFourText'],
      ['h3', 'glFour1'], ['p', 'glFour1Text'],
      ['h3', 'glFour2'], ['p', 'glFour2Text'],
      ['h3', 'glFour3'], ['p', 'glFour3Text'],
      ['h3', 'glFour4'], ['p', 'glFour4Text'],
      ['h2', 'glPatternsTitle'],
      ['h3', 'glPat_glider'], ['p', 'glPat_gliderText'],
      ['h3', 'glPat_ship'], ['p', 'glPat_shipText'],
      ['h3', 'glPat_pulsar'], ['p', 'glPat_pulsarText'],
      ['h3', 'glPat_penta'], ['p', 'glPat_pentaText'],
      ['h3', 'glPat_gun'], ['p', 'glPat_gunText'],
      ['h3', 'glPat_rpent'], ['p', 'glPat_rpentText'],
      ['h3', 'glPat_acorn'], ['p', 'glPat_acornText'],
      ['h3', 'glPat_diehard'], ['p', 'glPat_diehardText'],
      ['h3', 'glPat_replicator'], ['p', 'glPat_replicatorText'],
      ['h2', 'glRulesTitle'],
      ['h3', 'glRule_conway'], ['p', 'glRule_conwayText'],
      ['h3', 'glRule_highlife'], ['p', 'glRule_highlifeText'],
      ['h3', 'glRule_daynight'], ['p', 'glRule_daynightText'],
      ['h3', 'glRule_coral'], ['p', 'glRule_coralText'],
      ['h3', 'glRule_maze'], ['p', 'glRule_mazeText'],
      ['h3', 'glRule_seeds'], ['p', 'glRule_seedsText'],
      ['h2', 'glRunTitle'], ['p', 'glRunText1'], ['p', 'glRunText2'],
      ['h2', 'glAboutTitle'], ['p', 'glAboutText1'], ['p', 'glAboutText2'], ['p', 'glAboutText3'],
      ['h2', 'glGuideTitle'],
      ['p', 'glGuideDraw'], ['p', 'glGuideStamp'], ['p', 'glGuideStep'], ['p', 'glGuidePace'], ['p', 'glGuideCell'], ['p', 'glGuideRule'],
      ['h2', 'glMadeTitle'], ['p', 'glMade1'], ['p', 'glMade2'],
      ['h2', 'glSimpleTitle'], ['p', 'glSimple1'], ['p', 'glSimple2'],
    ],
  },
  'clay-pot-bbq': {
    titleKey: 'bbqTitle',
    descKey: 'bbqSubtitle',
    about: ['Clay pot smoker', 'Charcoal barbecue', 'Heat transfer', 'Parametric technical documentation', 'PDF generation'],
    body: [
      ['h2', 'bbqDownloadsTitle'],
      ['a', 'bbqV3Name', bbqGuides.v3], ['p', 'bbqV3Desc'], ['p', 'bbqV3Meta'],
      ['a', 'bbqV2Name', bbqGuides.v2], ['p', 'bbqV2Desc'], ['p', 'bbqV2Meta'],
      ['h2', 'bbqAboutTitle'], ['p', 'bbqAboutText1'], ['p', 'bbqAboutText2'],
      ['h2', 'bbqCompareTitle'],
      ['row', ['bbqColSpec', 'bbqColV2', 'bbqColV3']],
      ['row', ['bbqRowStatus', 'bbqV2Status', 'bbqV3Status']],
      ['row', ['bbqRowPots', 'bbqV2Pots', 'bbqV3Pots']],
      ['row', ['bbqRowAir', 'bbqV2Air', 'bbqV3Air']],
      ['row', ['bbqRowHeat', 'bbqV2Heat', 'bbqV3Heat']],
      ['row', ['bbqRowGap', 'bbqV2Gap', 'bbqV3Gap']],
      ['row', ['bbqRowLoss', 'bbqV2Loss', 'bbqV3Loss']],
      ['row', ['bbqRowCharcoal', 'bbqV2Charcoal', 'bbqV3Charcoal']],
      ['row', ['bbqRowGrate', 'bbqV2Grate', 'bbqV3Grate']],
      ['row', ['bbqRowSize', 'bbqV2Size', 'bbqV3Size']],
      ['row', ['bbqRowMass', 'bbqV2Mass', 'bbqV3Mass']],
      ['row', ['bbqRowPrice', 'bbqV2Price', 'bbqV3Price']],
      ['h2', 'bbqHowTitle'],
      ['p', 'bbqHow1'], ['p', 'bbqHow2'], ['p', 'bbqHow3'], ['p', 'bbqHow4'], ['p', 'bbqHow5'],
      ['h2', 'bbqFixTitle'],
      ['row', ['bbqColWeak', 'bbqColFix']],
      ['row', ['bbqWeak1', 'bbqFix1']], ['row', ['bbqWeak2', 'bbqFix2']], ['row', ['bbqWeak3', 'bbqFix3']],
      ['row', ['bbqWeak4', 'bbqFix4']], ['row', ['bbqWeak5', 'bbqFix5']], ['row', ['bbqWeak6', 'bbqFix6']],
      ['h2', 'bbqInsideTitle'],
      ['p', 'bbqInside1'], ['p', 'bbqInside2'], ['p', 'bbqInside3'], ['p', 'bbqInside4'], ['p', 'bbqInside5'],
      ['h2', 'bbqGenTitle'], ['p', 'bbqGenText'],
      ['p', 'bbqGen1'], ['p', 'bbqGen2'], ['p', 'bbqGen3'], ['p', 'bbqGen4'], ['p', 'bbqGen5'],
      ['h2', 'bbqSafetyTitle'], ['p', 'bbqSafetyText'],
    ],
  },
};

// The full JSON-LD graph for a page. Single builder for both the runtime
// <SEO> component and the prerender, so the two can't drift. Pass `page`
// ({ url, name, description, type?, about? }) for a sub-page node.
export function buildLdGraph(lang, page) {
  const l = lang === 'hu' ? 'hu' : 'en';
  const graph = [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      description: personLd.description[l],
      inLanguage: ['en', 'hu'],
    },
    {
      '@type': 'Person',
      '@id': `${SITE_URL}/#person`,
      name: personLd.name,
      url: `${SITE_URL}/${l}/`,
      jobTitle: personLd.jobTitle[l],
      description: personLd.description[l],
      knowsAbout: personLd.knowsAbout,
      sameAs: personLd.sameAs,
      knows: colleaguesLd.map((c) => ({ '@id': c.id })),
    },
    {
      '@type': 'Service',
      name: serviceLd.name[l],
      description: serviceLd.description[l],
      serviceType: serviceLd.serviceType,
      areaServed: serviceLd.areaServed,
      provider: { '@id': `${SITE_URL}/#person` },
    },
    ...colleaguesLd.map((c) => ({
      '@type': 'Person',
      '@id': c.id,
      name: c.name,
      url: c.url,
      jobTitle: c.jobTitle[l],
      sameAs: c.sameAs,
    })),
  ];
  if (!page) {
    graph.push(...productsLd.map((p) => ({
      '@type': 'SoftwareApplication',
      '@id': p.id,
      name: p.name,
      url: p.url,
      applicationCategory: p.applicationCategory,
      operatingSystem: 'Web',
      description: p.description[l],
      creator: { '@id': `${SITE_URL}/#person` },
      ...(p.sameAs && { sameAs: p.sameAs }),
    })));
  }
  if (page) {
    graph.push({
      '@type': page.type || 'WebPage',
      '@id': page.url,
      url: page.url,
      name: page.name,
      description: page.description,
      inLanguage: l,
      isPartOf: { '@id': `${SITE_URL}/#website` },
      author: { '@id': `${SITE_URL}/#person` },
      ...(page.about && { about: page.about.map((name) => ({ '@type': 'Thing', name })) }),
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}
