// Single source of truth for SEO meta + structured data, per language.
//
// Imported by the runtime <SEO> component (src/components/SEO.jsx),
// MyDevPortfolio.jsx, AND the build-time prerender script
// (scripts/prerender.mjs) so the static (crawlable) meta and the
// client-rendered meta can never drift apart.

export const SITE_URL = 'https://jmeszaros.dev';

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
