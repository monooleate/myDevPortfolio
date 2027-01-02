// The search on the sky: constellations, stars, the Sun, the Moon and the planets by any of their names.

/** A search does not mind accents and capitals. */
export const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const squash = (text) => plain(text).replace(/[^\p{L}\p{N}]/gu, ''); // nor spaces and hyphens: "nagymedve"

// what people call them, beside the official names; the famous groups lead to the constellation they are in
export const ALIASES = {
  UMa: ['Göncölszekér', 'Nagygöncöl', 'Big Dipper', 'Plough'], UMi: ['Kisgöncöl', 'Little Dipper'], Ori: ['Kaszás', "Orion's Belt"],
  Tau: ['Fiastyúk', 'Plejádok', 'Pleiades', 'Hyades'], Cyg: ['Northern Cross'], Sgr: ['Teapot'],
};

/** 0: the whole name, 1: its beginning, 2: the beginning of a word in it, 3: anywhere; Infinity: not at all. */
function rank(name, query) {
  const [whole, part] = [squash(name), squash(query)];
  if (whole === part) return 0;
  if (whole.startsWith(part)) return 1;
  if (` ${plain(name)}`.includes(` ${plain(query).trim()}`)) return 2;
  return whole.includes(part) ? 3 : Infinity;
}

/**
 * The items that answer the query, the best first; among equals the order of the list stays.
 * @param items [{ names: [string] }]
 * @returns the items, with `by`: the name that was found
 */
export function search(items, query, most = 30) {
  if (!squash(query)) return [];
  return items.map((item) => {
    const ranks = item.names.map((name) => rank(name, query));
    const best = Math.min(...ranks);
    return { ...item, best, by: item.names[ranks.indexOf(best)] };
  }).filter((item) => item.best < Infinity).sort((a, b) => a.best - b.best).slice(0, most);
}
