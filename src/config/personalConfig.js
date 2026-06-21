export const yourName = {
    name: "János Mészáros",
}

export const educationDetailsEng = [
  {
    yearRange: "2024 - ",
    title: "Self-Learner",
    place: "ZeroToMastery, Internet",
    desc: "I am learning software engineering.",
  },
  {
    yearRange: "2015 - 2016",
    title: "Engineering Economist",
    place: "University of Budapest",
    desc: `Base my finance knowledge. Finance and Accounting Specialization Thesis: "Sensibility analysis of unit utilization changing on EBITDA"`,
  },
  {
    yearRange: "2007 - 2012",
    title: "MSc in Chemical Engineering",
    place: "University of Veszprém",
    desc: "Petroleum and Petrochemical Technology Specialization",
  },
];

export const educationDetailsHun = [
  {
    yearRange: "2024 - ",
    title: "Computer Science",
    place: "ZeroToMastery, Internet",
    desc: "Software mérnök készségek elsajátítása önképzéssel",
  },
  {
    yearRange: "2015 - 2016",
    title: "Mérnök közgazdász BsC",
    place: "Budapesti Gazdasági Főiskola",
    desc: "Gazdasági tevékenységet folytató cégek pénzügyi hátterének megértése volt a célom",
  },
  {
    yearRange: "2007 - 2012",
    title: "Vegyészmérnök MsC",
    place: "Veszprémi egyetem",
    desc: "Mol Ásványolaj- és Széntechnológiai Intézeti Tanszéken végeztem",
  },
];

export const experienceDetailsEng = [
  {
    yearRange: "2026 - ",
    title: "Freelancing",
    place: "Various",
    desc: "Web and Software development",
  },
  {
    yearRange: "2020 - 2026",
    title: "Plant manager",
    place: "Various",
    desc: "Managed chemical plants with focus on optimization and safe operations.",
  },
  {
    yearRange: "2015 - 2020",
    title: "Technologist",
    place: "MOL",
    desc: "Technology coordination of 10 plants. Providing project management to implement, coordinate and supervise strategic projects.",
  },
  {
    yearRange: "2013 - 2015",
    title: "Lean Expert",
    place: "MOL",
    desc: "\"Change agent\" role leading teams across multiple chemical-industry sites.",
  },
];

export const experienceDetailsHun = [
  {
    yearRange: "2024 - ",
    title: "Freelancing",
    place: "Magyarország",
    desc: "Web - és Software fejlesztés",
  },
  {
    yearRange: "2020 - 2023",
    title: "Termelés vezető",
    place: "Szolnok",
    desc: "Vegyi üzemeket irányítottam, különös figyelmet fordítva az optimalizálás és a biztonságos működésre",
  },
  {
    yearRange: "2015 - 2020",
    title: "Technológus",
    place: "MOL",
    desc: "10 üzem technológiai koordinációja. Projektmenedzsment biztosítása a stratégiai projektek megvalósításához, koordinálásához és felügyeletéhez",
  },
  {
    yearRange: "2013 - 2015",
    title: "Lean szakértő",
    place: "MOL",
    desc: "'Változásmenedzser' szerepben vezettem csapatokat több vegyipari telephelyen",
  },
];

// High-value competencies (the four pillars), not a framework checklist.
// Follows the same Eng/Hun pattern as education/experience above.
export const competenciesEng = [
  {
    title: "Production RAG & agentic systems",
    desc: "Retrieval-augmented and agentic AI that ships to production — grounded in real documents and workflows, not demos.",
  },
  {
    title: "Self-hosted & on-prem architecture",
    desc: "Offline-tolerant, self-hosted systems for places where cloud SaaS isn't an option — chemical plants, regulated and air-gapped sites.",
  },
  {
    title: "Technical SEO for the AI-search era",
    desc: "Sites engineered to be found and cited by AI search (ChatGPT, Perplexity, Google AI Overviews): server-rendered content, structured data, crawlability.",
  },
  {
    title: "Industrial & process digitalization",
    desc: "Turning plant-floor and B2B operations into software — shift tooling, optimization, automation — with an engineer's grasp of the process.",
  },
];

export const competenciesHun = [
  {
    title: "Production RAG és ágens rendszerek",
    desc: "Éles üzembe kerülő retrieval-augmented és ágens alapú AI — valós dokumentumokra és munkafolyamatokra építve, nem demókra.",
  },
  {
    title: "Saját üzemeltetésű és on-prem architektúra",
    desc: "Offline-tűrő, saját üzemeltetésű rendszerek oda, ahol a felhős SaaS nem opció — vegyipari üzemek, szabályozott és zárt hálózatú telephelyek.",
  },
  {
    title: "Technikai SEO az AI-keresés korában",
    desc: "Olyan oldalak, amelyeket az AI-keresés (ChatGPT, Perplexity, Google AI Overviews) megtalál és idéz: szerver oldalon renderelt tartalom, strukturált adatok, bejárhatóság.",
  },
  {
    title: "Ipari és folyamat-digitalizáció",
    desc: "Üzemi és B2B működés szoftverré alakítása — műszaknapló, optimalizálás, automatizálás — a folyamat mérnöki ismeretével.",
  },
];

// Secondary, smaller tech list. Keep to what is actually used/evidenced.
// TODO(jmeszaros): confirm AI/data stack to list explicitly (e.g. Python,
// a vector DB, specific LLM APIs) if you want them shown here.
export const techStack = [
  "React",
  "Node.js",
  "JavaScript",
  "TypeScript",
  "Tailwind CSS",
  "Vite",
  "Deno",
  "Git",
  "VBA",
  "Office Script",
  "Power Automate",
];

export const hireMeText = {
    description: `Let's work together to bring your projects to life.`,
}

// Rotating proof-points under the hero headline (value props, not job titles).
export const introSecDetails = {
  typeWritterHeadingsEng: [
      "Plant-floor experience",
      "Production RAG & agents",
      "On-prem & offline-tolerant",
      "Technical SEO for AI search",
      "Full-stack delivery",
  ],
  typeWritterHeadingsHun: [
    "Üzemi tapasztalat",
    "Production RAG és ágensek",
    "On-prem és offline-tűrő",
    "Technikai SEO az AI-kereséshez",
    "Full-stack fejlesztés",
  ],
};

export const certificates = [
  {
    training: 'JavaScript: The Advanced Concepts',
    school: "Zero to Mastery",
    completion: '2024-06-28',
    location: '/certificates/advancedJavascript.jpg',
  },
  {
    training: 'Complete Web Developer in 2024: Zero to Mastery',
    school: "Zero to Mastery",
    completion: '2024-07-19',
    location: '/certificates/webDeveloper.jpg',
  },
  {
    training: 'TypeScript Bootcamp: Zero to Mastery',
    school: "Zero to Mastery",
    completion: '2024-08-21',
    location: '/certificates/typeScript.jpg',
  },
  {
    training: 'Deno: The complete Guide',
    school: "Zero to Mastery",
    completion: '2024-09-12',
    location: '/certificates/deno.jpg',
  },
  {
    training: 'SEO Bootcamp: Learn Search Engine Optimization',
    school: "Zero to Mastery",
    completion: '2025-02-06',
    location: '/certificates/seo.jpg',
  },
]
