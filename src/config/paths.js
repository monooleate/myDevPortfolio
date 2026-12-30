// The address of every project page, in both languages.
//
// A page is known everywhere by its English slug (the keys of projectPages in
// seoContent.js). English addresses use it as it is; Hungarian ones use the word
// below. Never write an address by hand: call projectPath(lang, slug).
//
// Hungarian pages lived under /hu/projects/<English slug>/ until 2026-12-29;
// oldPaths() lists those, and the prerender turns them into 301 redirects.
// Renaming a page again? Add its previous address there too.

const SECTION = { en: 'projects', hu: 'projektek' };

const HU = {
  pathfinder: 'utkereso',
  weather: 'idojaras',
  markdown: 'markdown',
  colors: 'szinpaletta',
  calculator: 'szamologep',
  pomodoro: 'pomodoro',
  molecular: 'molekulatomeg',
  'group-testing': 'csoportos-teszteles',
  'black-hole': 'fekete-lyuk',
  'traffic-jam': 'forgalmi-dugo',
  'game-of-life': 'eletjatek',
  'factory-line': 'gyartosor',
  'cutting-stock': 'szabasterv',
  'meat-stall': 'hus-maghomerseklet',
  metronomes: 'metronomok',
  'humanity-hourglass': 'homokora',
  'sixty-kilometres': 'hatvan-kilometer',
  'sky-through-time': 'egbolt-az-idoben',
  'turing-patterns': 'turing-mintak',
  'ant-colony': 'hangyaboly',
  'clay-pot-bbq': 'agyagcserep-bbq',
};

export const slugs = Object.keys(HU);

/** '/hu/projektek/homokora/'; without a slug the list of projects. */
export function projectPath(lang, slug) {
  const l = lang === 'hu' ? 'hu' : 'en';
  if (!slug) return `/${l}/${SECTION[l]}/`;
  if (!(slug in HU)) throw new Error(`No address for the project page "${slug}" (src/config/paths.js)`);
  return `/${l}/${SECTION[l]}/${l === 'hu' ? HU[slug] : slug}/`;
}

/** Which project page an address means: { lang, slug } (slug null = the list), or null. Also knows the old Hungarian addresses. */
export function readPath(pathname) {
  const [lang, section, word, ...rest] = pathname.split('/').filter(Boolean);
  if (rest.length || !(lang in SECTION)) return null;
  if (section !== SECTION[lang] && section !== SECTION.en) return null;
  if (!word) return { lang, slug: null };
  const slug = section === SECTION.hu ? slugs.find((s) => HU[s] === word) : slugs.find((s) => s === word);
  return slug ? { lang, slug } : null;
}

/** The same page in another language. */
export function pathIn(lang, pathname) {
  const page = readPath(pathname);
  return page ? projectPath(lang, page.slug) : pathname.replace(/^\/(en|hu)(?=\/|$)/, `/${lang}`);
}

/** [old, new] for every Hungarian address that changed. */
export function oldPaths() {
  return [...slugs, null].map((slug) => [`/hu/${SECTION.en}/${slug ? `${slug}/` : ''}`, projectPath('hu', slug)]);
}
