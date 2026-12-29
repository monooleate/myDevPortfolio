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
      'Chemical engineer building industrial software, production AI automation (RAG, agents) and technical SEO for industrial and B2B clients.',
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
      'Vegyészmérnök, aki ipari szoftvert, éles AI-automatizálást (RAG, ágensek) és technikai SEO-t épít ipari és B2B ügyfeleknek.',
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

// Social share image (1200×630), one per page and language. `slug`: 'home',
// 'projects' or an English project slug, in both languages. The files
// are made by scripts/og-images.mjs (`npm run og`); the prerender fails if one
// is missing.
export const OG_SIZE = { width: 1200, height: 630 };
export function ogImagePath(lang, slug = 'home') {
  return `/og/${lang === 'hu' ? 'hu' : 'en'}-${slug}.jpg`;
}

// Project sub-pages, by English slug; their addresses are in paths.js. Used by LayoutForProjects
// (runtime <title>/description) AND scripts/prerender.mjs (static HTML per
// project, so non-JS crawlers don't get the homepage's canonical). Adding a
// project? Add it here, or the page ships with duplicate homepage metadata.
//   titleKey / descKey: i18n keys of the heading and the intro on the page;
//                       what search results show is in searchTexts below
//   ldType / about:     optional schema.org page type + topics
//   body:               optional entries for the static fallback:
//                         [tag, i18nKey]            e.g. ['p', 'gtStep1']
//                         ['row', [key, key, ...]]  a table row as one line
//                         ['a', i18nKey, href]      a crawlable link (downloads);
//                                                   href may be { en, hu }
export const projectPages = {
  // descKey: use the portfolio card copy, which describes the page, not a UI
  // hint such as an input placeholder.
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
  'factory-line': {
    titleKey: 'flTitle',
    descKey: 'flSubtitle',
    ldType: ['WebPage', 'LearningResource'],
    about: ['Production line', 'Bottleneck', "Little's law", 'Theory of constraints', 'Work in process', 'Queueing theory', 'OPEREX'],
    body: [
      ['p', 'flLead'],
      ['h2', 'flExpTitle'],
      ['h3', 'flExp1'],
      ['p', 'flExp1Text'],
      ['h3', 'flExp2'],
      ['p', 'flExp2Text'],
      ['h3', 'flExp3'],
      ['p', 'flExp3Text'],
      ['h3', 'flExp4'],
      ['p', 'flExp4Text'],
      ['h2', 'flLawTitle'],
      ['p', 'flLaw1'],
      ['p', 'flLaw2'],
      ['p', 'flLittlePlain'],
      ['h2', 'flRealTitle'],
      ['p', 'flReal1'],
      ['p', 'flReal2'],
      ['a', 'flOperexLink', { en: 'https://operex.eu/', hu: 'https://operex.eu/hu/' }],
      ['a', 'flAnalyticsLink', { en: 'https://operex.eu/operations-analytics/', hu: 'https://operex.eu/hu/uzemeltetesi-analitika/' }],
      ['h2', 'flAboutTitle'],
      ['p', 'flAbout1'],
      ['p', 'flAbout2'],
      ['p', 'flAbout3'],
      ['h2', 'flGuideTitle'],
      ['p', 'flGuideCycle'],
      ['p', 'flGuideLimit'],
      ['p', 'flGuideCv'],
      ['p', 'flGuideStop'],
      ['p', 'flGuideColour'],
      ['h2', 'flMadeTitle'],
      ['p', 'flMade1'],
      ['p', 'flMade2'],
      ['h2', 'flSimpleTitle'],
      ['p', 'flSimple1'],
      ['p', 'flSimple2'],
    ],
  },
  'cutting-stock': {
    titleKey: 'csTitle',
    descKey: 'csSubtitle',
    ldType: ['WebPage', 'LearningResource'],
    about: ['Cutting stock problem', 'Guillotine cutting', 'Panel saw', 'Combinatorial optimization', 'NP-hardness', 'CutOptim'],
    body: [
      ['p', 'csLead'],
      ['h2', 'csMachineTitle'],
      ['p', 'csMachineText'],
      ['h2', 'csHardTitle'],
      ['p', 'csHard1'],
      ['p', 'csHard2'],
      ['h2', 'csRealTitle'],
      ['p', 'csReal1'],
      ['p', 'csReal2'],
      ['a', 'csCutoptimLink', { en: 'https://cutoptim.com', hu: 'https://cutoptim.com/hu' }],
      ['a', 'csEngineLink', { en: 'https://cutoptim.com/engine', hu: 'https://cutoptim.com/hu/engine' }],
      ['h2', 'csHowTitle'],
      ['p', 'csHow1'],
      ['p', 'csHow2'],
      ['h2', 'csGuideTitle'],
      ['p', 'csGuideDrag'],
      ['p', 'csGuideTurn'],
      ['p', 'csGuideKeys'],
      ['p', 'csGuideBack'],
      ['p', 'csGuideMachine'],
      ['h2', 'csMadeTitle'],
      ['p', 'csMade1'],
      ['p', 'csMade2'],
      ['h2', 'csSimpleTitle'],
      ['p', 'csSimple1'],
      ['p', 'csSimple2'],
    ],
  },
  'meat-stall': {
    titleKey: 'mhTitle',
    descKey: 'mhSubtitle',
    ldType: ['WebPage', 'LearningResource'],
    about: ['Barbecue stall', 'Heat conduction', 'Evaporative cooling', 'Core temperature', 'Pulled pork', 'Texas crutch'],
    body: [
      ['p', 'mhLead'],
      ['h2', 'mhStallTitle'],
      ['p', 'mhStall1'],
      ['p', 'mhStall2'],
      ['h2', 'mhFoilTitle'],
      ['p', 'mhFoil1'],
      ['p', 'mhFoil2'],
      ['h2', 'mhMathTitle'],
      ['p', 'mhMath1'],
      ['p', 'mhMath2'],
      ['h2', 'mhGuideTitle'],
      ['p', 'mhGuideThick'],
      ['p', 'mhGuideAir'],
      ['p', 'mhGuideTarget'],
      ['p', 'mhGuideFoil'],
      ['p', 'mhGuideTime'],
      ['h2', 'mhMadeTitle'],
      ['p', 'mhMade1'],
      ['p', 'mhMade2'],
      ['h2', 'mhSimpleTitle'],
      ['p', 'mhSimple1'],
      ['p', 'mhSimple2'],
    ],
  },
  'metronomes': {
    titleKey: 'mtTitle',
    descKey: 'mtSubtitle',
    ldType: ['WebPage', 'LearningResource'],
    about: ['Synchronization', 'Metronome', 'Coupled oscillators', 'Christiaan Huygens', 'Kuramoto model', 'Emergence'],
    body: [
      ['p', 'mtLead'],
      ['h2', 'mtWhyTitle'],
      ['h3', 'mtWhy1'],
      ['p', 'mtWhy1Text'],
      ['h3', 'mtWhy2'],
      ['p', 'mtWhy2Text'],
      ['h3', 'mtWhy3'],
      ['p', 'mtWhy3Text'],
      ['h2', 'mtMeasureTitle'],
      ['p', 'mtMeasure1'],
      ['h2', 'mtAboutTitle'],
      ['p', 'mtAbout1'],
      ['p', 'mtAbout2'],
      ['p', 'mtAbout3'],
      ['h2', 'mtGuideTitle'],
      ['p', 'mtGuideCount'],
      ['p', 'mtGuideBoard'],
      ['p', 'mtGuideSpread'],
      ['p', 'mtGuideFix'],
      ['p', 'mtGuideSound'],
      ['h2', 'mtMadeTitle'],
      ['p', 'mtMade1'],
      ['p', 'mtMade2'],
      ['h2', 'mtSimpleTitle'],
      ['p', 'mtSimple1'],
      ['p', 'mtSimple2'],
    ],
  },
  'turing-patterns': {
    titleKey: 'tuTitle',
    descKey: 'tuSubtitle',
    ldType: ['WebPage', 'LearningResource'],
    about: ['Turing pattern', 'Reaction–diffusion system', 'Gray–Scott model', 'Morphogenesis', 'Alan Turing', 'Animal coat patterns'],
    body: [
      ['p', 'tuLead'],
      ['h3', 'tuPre_zebra'],
      ['p', 'tuPre_zebraText'],
      ['h3', 'tuPre_leopard'],
      ['p', 'tuPre_leopardText'],
      ['h3', 'tuPre_giraffe'],
      ['p', 'tuPre_giraffeText'],
      ['h3', 'tuPre_cells'],
      ['p', 'tuPre_cellsText'],
      ['h3', 'tuPre_coral'],
      ['p', 'tuPre_coralText'],
      ['h3', 'tuPre_waves'],
      ['p', 'tuPre_wavesText'],
      ['h2', 'tuMap'],
      ['p', 'tuMapText'],
      ['h2', 'tuRecipeTitle'],
      ['p', 'tuRecipeText'],
      ['h3', 'tuRecipe1'],
      ['p', 'tuRecipe1Text'],
      ['h3', 'tuRecipe2'],
      ['p', 'tuRecipe2Text'],
      ['h3', 'tuRecipe3'],
      ['p', 'tuRecipe3Text'],
      ['h3', 'tuRecipe4'],
      ['p', 'tuRecipe4Text'],
      ['h2', 'tuAboutTitle'],
      ['p', 'tuAbout1'],
      ['p', 'tuAbout2'],
      ['p', 'tuAbout3'],
      ['h2', 'tuGuideTitle'],
      ['p', 'tuGuidePaint'],
      ['p', 'tuGuideMap'],
      ['p', 'tuGuideF'],
      ['p', 'tuGuideK'],
      ['p', 'tuGuideSkin'],
      ['h2', 'tuMadeTitle'],
      ['p', 'tuMade1'],
      ['p', 'tuMade2'],
      ['h2', 'tuSimpleTitle'],
      ['p', 'tuSimple1'],
      ['p', 'tuSimple2'],
    ],
  },
  'humanity-hourglass': {
    titleKey: 'hgTitle',
    descKey: 'hgSubtitle',
    ldType: ['WebPage', 'LearningResource'],
    about: ['World population', 'Demographic history', 'Human history', 'Number of humans who have ever lived', 'Data visualization', 'Hourglass'],
    body: [
      ['p', 'hgLead'],
      ['h2', 'hgShareTitle'],
      ['p', 'hgShareText'],
      ['h2', 'hgFactTitle'],
      ['h3', 'hgFact1'],
      ['p', 'hgFact1Text'],
      ['h3', 'hgFact2'],
      ['p', 'hgFact2Text'],
      ['h3', 'hgFact3'],
      ['p', 'hgFact3Text'],
      ['h2', 'hgAboutTitle'],
      ['p', 'hgAbout1'],
      ['p', 'hgAbout2'],
      ['p', 'hgAbout3'],
      ['h2', 'hgGuideTitle'],
      ['p', 'hgGuideTime'],
      ['p', 'hgGuideAhead'],
      ['p', 'hgGuideNear'],
      ['p', 'hgGuideZoom'],
      ['p', 'hgGuideTouch'],
      ['p', 'hgGuideYou'],
      ['p', 'hgGuideSound'],
      ['h2', 'hgMadeTitle'],
      ['p', 'hgMade1'],
      ['p', 'hgMade2'],
      ['h2', 'hgSimpleTitle'],
      ['p', 'hgSimple1'],
      ['p', 'hgSimple2'],
      ['p', 'hgSimple3'],
      ['p', 'hgSimple4'],
    ],
  },
  'ant-colony': {
    titleKey: 'acTitle',
    descKey: 'acSubtitle',
    ldType: ['WebPage', 'LearningResource'],
    about: ['Ant colony', 'Ant colony optimization algorithms', 'Swarm intelligence', 'Stigmergy', 'Shortest path problem', 'Pheromone trail'],
    body: [
      ['p', 'acLead'],
      ['h3', 'acExp_bridge'],
      ['p', 'acExp_bridgeText'],
      ['h3', 'acExp_empty'],
      ['p', 'acExp_emptyText'],
      ['h3', 'acExp_maze'],
      ['p', 'acExp_mazeText'],
      ['h3', 'acExp_shortcut'],
      ['p', 'acExp_shortcutText'],
      ['h2', 'acLearnTitle'],
      ['p', 'acLearn1'],
      ['p', 'acLearn2'],
      ['h2', 'acRuleTitle'],
      ['h3', 'acRule1'],
      ['p', 'acRule1Text'],
      ['h3', 'acRule2'],
      ['p', 'acRule2Text'],
      ['h3', 'acRule3'],
      ['p', 'acRule3Text'],
      ['h2', 'acAboutTitle'],
      ['p', 'acAbout1'],
      ['p', 'acAbout2'],
      ['p', 'acAbout3'],
      ['h2', 'acGuideTitle'],
      ['p', 'acGuideWall'],
      ['p', 'acGuideMove'],
      ['p', 'acGuideCount'],
      ['p', 'acGuideFade'],
      ['p', 'acGuideScent'],
      ['h2', 'acMadeTitle'],
      ['p', 'acMade1'],
      ['p', 'acMade2'],
      ['h2', 'acSimpleTitle'],
      ['p', 'acSimple1'],
      ['p', 'acSimple2'],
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

// What a search result shows. The heading on the page may be playful; this says
// what the page is. [title without the name, description]; without a
// description the intro (descKey) is used. The build stops if one is too long.
export const META_MAX = { title: 60, description: 150 };
const searchTexts = {
  pathfinder: {
    en: ['Pathfinding Visualizer: BFS, DFS, Dijkstra',
      "BFS, DFS and Dijkstra's algorithm step by step on a grid. Draw walls, place the start and the goal, and watch how each one finds its way."],
    hu: ['Útkereső algoritmusok: BFS, DFS, Dijkstra',
      'BFS, DFS és Dijkstra lépésről lépésre egy rácson. Rajzolj falakat, tedd le a startot és a célt, és nézd, hogyan talál oda mindegyik.'],
  },
  weather: {
    en: ['Weather App with 5-Day Forecast'],
    hu: ['Időjárás és 5 napos előrejelzés'],
  },
  markdown: {
    en: ['Online Markdown Editor with Live Preview'],
    hu: ['Online Markdown szerkesztő előnézettel'],
  },
  colors: {
    en: ['Color Palette Generator with Hex Codes'],
    hu: ['Színpaletta generátor hex kódokkal'],
  },
  calculator: {
    en: ['Online Scientific Calculator'],
    hu: ['Online tudományos számológép'],
  },
  pomodoro: {
    en: ['Online Pomodoro Timer'],
    hu: ['Online Pomodoro időzítő'],
  },
  molecular: {
    en: ['Molecular Weight Calculator from Formula'],
    hu: ['Molekulatömeg-kalkulátor képletből'],
  },
  'group-testing': {
    en: ['Poisoned Wine Puzzle and Group Testing',
      '1000 bottles of wine, one poisoned, one round of tasting: how many tasters do you need? Binary encoding and Dorfman pooling, with a simulator.'],
    hu: ['Mérgezett bor feladvány: csoportos teszt',
      '1000 üveg bor, egy mérgezett, egyetlen kóstolás: hány kóstoló kell? Bináris kódolás és Dorfman-féle csoportos tesztelés, szimulátorral.'],
  },
  'black-hole': {
    en: ['Spinning Black Hole: Live Kerr Ray Tracer',
      'A spinning (Kerr) black hole, ray traced live in your browser. Change the spin, the view angle, the disk temperature and the light bending.'],
    hu: ['Forgó fekete lyuk: élő Kerr-sugárkövetés',
      'Forgó (Kerr-) fekete lyuk, amelyet a böngésződ élőben, sugárkövetéssel számol. Állítsd a perdületet, a rálátást és a korong hőmérsékletét.'],
  },
  'traffic-jam': {
    en: ['Phantom Traffic Jam Simulator',
      'Interactive traffic simulation: on a ring road the jam forms by itself. Change the number of cars, tap one brake, or add a smart car.'],
    hu: ['Fantomdugó: miért áll meg a forgalom?',
      'Interaktív forgalomszimuláció: a dugó magától alakul ki a körpályán. Állítsd az autók számát, fékezz egyet, vagy küldj be egy okos autót.'],
  },
  'game-of-life': {
    en: ['Game of Life: a Whole Zoo from Four Rules',
      "Interactive Conway's Game of Life: draw cells, launch a glider or a glider gun, watch the population and rewrite the rules."],
    hu: ['Életjáték: egész élővilág négy szabályból',
      'Conway életjátéka interaktívan: rajzolj sejteket, indíts siklót vagy siklóágyút, kövesd a népességet, és írd át a szabályokat.'],
  },
  'factory-line': {
    en: ['Production Line Bottleneck Simulator',
      "Interactive production line with five machines: bottleneck, WIP limit and Little's law. See why speeding up the wrong machine does not help."],
    hu: ['Szűk keresztmetszet: gyártósor-szimulátor',
      'Interaktív gyártósor öt géppel: szűk keresztmetszet, készletkorlát és Little törvénye. Nézd meg, miért nem segít, ha a rossz gépet gyorsítod.'],
  },
  'cutting-stock': {
    en: ['Cutting Stock Game: Can You Cut It Better?',
      "Cutting optimization as a game: lay the parts out on a board and compare your waste with an algorithm's."],
    hu: ['Szabásoptimalizálás: te vagy a jobb?',
      'Szabásoptimalizálás játékként: rakd ki a darabokat egy bútorlapra, és mérd össze a hulladékodat egy algoritmuséval.'],
  },
  'meat-stall': {
    en: ['The BBQ Stall: Why Meat Stops at 65 °C',
      'Why does the core temperature stop at 65 °C? Interactive heat model for barbecue: the stall, wrapping in foil and the effect of thickness.'],
    hu: ['Pulled pork stall: miért áll meg a hús?',
      'Miért áll meg a maghőmérséklet 65 foknál? Interaktív hőmodell a barbecue-hoz: a megtorpanás, a fóliázás és a vastagság hatása.'],
  },
  metronomes: {
    en: ['Metronome Synchronization Simulator',
      'Metronomes on a rolling board fall in step by themselves. Change their number, the board and the mismatch, with sound and a live chart.'],
    hu: ['Metronómok szinkronban: szimuláció',
      'Guruló deszkán a metronómok maguktól összehangolódnak. Állítsd a számukat, a deszkát és az eltérésüket, hanggal és élő diagrammal.'],
  },
  'turing-patterns': {
    en: ['Turing Patterns: How Zebras Get Stripes',
      'Turing patterns live: zebra stripes, leopard spots, giraffe and coral from two reacting substances. Paint and explore the map of patterns.'],
    hu: ['Turing-minták: így lesz csíkos a zebra',
      'Turing-minták élőben: zebracsík, leopárdfolt, zsiráf és korall két reagáló anyagból. Fess bele, és fedezd fel a minták térképét.'],
  },
  'humanity-hourglass': {
    en: ['How Many People Ever Lived? An Hourglass',
      'About 117.6 billion people have ever been born. See them as sand: the living on top, the dead in layers by era. Find your own grain.'],
    hu: ['Hány ember élt a Földön? Homokóra',
      'Eddig nagyjából 117,6 milliárd ember született. Nézd meg őket homokként: felül az élők, alul a halottak rétegei. Keresd meg a saját szemed!'],
  },
  'ant-colony': {
    en: ['Ant Colony Simulation: The Shortest Path',
      'Five hundred ants find a nearly shortest path with scent trails. Draw walls, move the food and compare with the calculated best route.'],
    hu: ['Hangyaboly-szimuláció: a legrövidebb út',
      'Ötszáz hangya illatnyomokkal találja meg a közel legrövidebb utat. Rajzolj falat, mozgasd az ételt, és vesd össze a kiszámolt legjobbal.'],
  },
  'clay-pot-bbq': {
    en: ['Clay Pot BBQ: Smoker Built from Flowerpots',
      'A charcoal oven and smoker built from terracotta flowerpots: the built V2 and the redesigned V3, with free build and user guides as PDF.'],
    hu: ['Agyagcserép BBQ: sütő virágcserepekből',
      'Faszenes sütő és füstölő terrakotta virágcserepekből: a megépített V2 és az áttervezett V3, letölthető építési és használati útmutatóval.'],
  },
};
const indexTitle = { en: 'Projects: SaaS, AI and Interactive Labs', hu: 'Projektek: SaaS, AI és interaktív laborok' };

/** <title> and meta description of a project page, or of the index without a slug. */
export function pageMeta(lang, slug, text) {
  const l = lang === 'hu' ? 'hu' : 'en';
  const [title, description] = slug ? searchTexts[slug]?.[l] ?? [text(projectPages[slug].titleKey)] : [indexTitle[l]];
  return {
    title: `${title} | ${text('myName')}`,
    description: description ?? text(slug ? projectPages[slug].descKey : 'portfolioIntro'),
  };
}
