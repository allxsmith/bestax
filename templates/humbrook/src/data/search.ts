// Finds what was said and shared, whether or not it's asked for in the same
// words. A word also finds its other forms, the words people here use for the
// same thing, and itself with a letter wrong. A real app would do this on its
// server, over an index.

export type FindKind = 'message' | 'said' | 'file' | 'person';

/** Something a search can find. */
export interface Findable {
  id: string;
  kind: FindKind;
  text: string;
  /** Words that find it and aren't in the line it shows. */
  more?: string;
  who: string;
  channel?: string;
  at: number;
}

export interface Hit<T extends Findable = Findable> {
  item: T;
  /** The words in its text that found it, as they're written there. */
  words: string[];
}

/** Words that mean nearly the same here. The first form of each is enough. */
const ALIKE = [
  ['heavy', 'weight', 'weigh', 'load', 'lb', 'pound'],
  ['price', 'cost', 'money', 'pay', 'deposit', 'invoice'],
  ['color', 'paint', 'teal', 'green', 'shade'],
  ['bike', 'bicycle', 'haywain'],
  ['picture', 'photo', 'image', 'drawing', 'draw'],
  ['label', 'sticker', 'proof', 'print'],
  ['battery', 'charge', 'power', 'socket'],
  ['bend', 'bent', 'twist', 'flex'],
  ['dealer', 'shop', 'store'],
  ['deliver', 'van', 'ship', 'send'],
  ['snack', 'biscuit', 'cookie', 'cake'],
  ['launch', 'release', 'start'],
  ['visitor', 'guest', 'tour', 'library'],
  ['meet', 'call', 'talk'],
];

/** Words that say nothing about what is looked for. */
const EMPTY = new Set(
  'a an and are at be but by did do does for from had has have how i if in is it its me my of on or our so than that the their them there these they this to was we were what when where which who why will with would you your'.split(
    ' '
  )
);

const WORD = /[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’]\p{L}[\p{L}\p{M}]*)?/gu;

/** A word without its ending, so "loaded" and "loads" are both "load". */
export function stem(word: string) {
  const plain = word
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/['’].*$/, '');
  if (plain.length < 4) return plain;
  const cut = plain
    .replace(/ies$/, 'y')
    .replace(/([^s])s$/, '$1')
    .replace(/(?:ing|ed|er)$/, '')
    .replace(/e$/, '');
  return cut.length < 3 ? plain : cut;
}

const ALIKE_STEMS = ALIKE.map(words => words.map(stem));

/** Whether two words are one letter apart: one wrong, missing, extra or swapped. */
export function isNear(a: string, b: string) {
  if (a === b) return true;
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  if (long.length - short.length > 1) return false;
  let from = 0;
  while (from < short.length && short[from] === long[from]) from += 1;
  const rest = (word: string, skip: number) => word.slice(from + skip);
  if (short.length < long.length) return rest(short, 0) === rest(long, 1);
  return (
    rest(short, 1) === rest(long, 1) ||
    (short[from] === long[from + 1] &&
      short[from + 1] === long[from] &&
      rest(short, 2) === rest(long, 2))
  );
}

/** How well a word found answers the word asked for, from 0 to 4. */
function score(asked: string, found: string, isLast: boolean) {
  const [a, f] = [asked.toLowerCase(), found.toLowerCase()];
  if (a === f) return 4;
  const [root, other] = [stem(asked), stem(found)];
  if (root === other) return 3;
  // The word still being typed finds what it may become.
  if (isLast && a.length > 1 && f.startsWith(a)) return 2.5;
  if (ALIKE_STEMS.some(all => all.includes(root) && all.includes(other)))
    return 1.5;
  return a.length > 4 && isNear(root, other) ? 1 : 0;
}

const wordsOf = (text: string) => text.match(WORD) ?? [];

/** The words a search goes by. One of only empty words goes by all of them. */
function askedFor(query: string) {
  const all = wordsOf(query);
  const telling = all.filter(word => !EMPTY.has(word.toLowerCase()));
  return telling.length ? telling : all;
}

/** What the query finds, the best first and then the newest. */
export function findIn<T extends Findable>(
  items: readonly T[],
  query: string
): Hit<T>[] {
  const asked = askedFor(query);
  if (!asked.length) return [];
  const phrase = query.trim().toLowerCase();
  // All but one of several words is near enough, unless there are only two.
  const needed = asked.length > 2 ? asked.length - 1 : asked.length;
  return items
    .map(item => {
      const shown = wordsOf(item.text);
      const hidden = wordsOf(item.more ?? '');
      const words = new Set<string>();
      let total = 0;
      let met = 0;
      asked.forEach((word, k) => {
        const isLast = k === asked.length - 1;
        const best = (among: string[]) =>
          Math.max(0, ...among.map(one => score(word, one, isLast)));
        const top = Math.max(best(shown), best(hidden) * 0.75);
        if (top === 0) return;
        met += 1;
        total += top;
        for (const one of shown) if (score(word, one, isLast)) words.add(one);
      });
      if (asked.length > 1 && item.text.toLowerCase().includes(phrase))
        total += 4;
      return { item, words: [...words], total, met };
    })
    .filter(({ met }) => met >= needed)
    .sort((a, b) => b.total - a.total || b.item.at - a.item.at)
    .map(({ item, words }) => ({ item, words }));
}

/** The words that found something and weren't typed, the commonest first. */
export function alsoFor(hits: readonly Hit[], query: string, most = 3) {
  const typed = new Set(askedFor(query).map(stem));
  const counts = new Map<string, { word: string; count: number }>();
  for (const { words } of hits)
    for (const word of words) {
      const root = stem(word);
      if ([...typed].some(one => root.startsWith(one))) continue;
      const known = counts.get(root) ?? { word: word.toLowerCase(), count: 0 };
      counts.set(root, { ...known, count: known.count + 1 });
    }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || (a.word < b.word ? -1 : 1))
    .slice(0, most)
    .map(({ word }) => word);
}

/** A text in pieces, those that found it marked. */
export function marked(text: string, words: readonly string[]) {
  const found = new Set(words.map(word => word.toLowerCase()));
  const pieces: { text: string; isFound: boolean }[] = [];
  let from = 0;
  for (const match of text.matchAll(WORD)) {
    if (!found.has(match[0].toLowerCase())) continue;
    if (match.index > from)
      pieces.push({ text: text.slice(from, match.index), isFound: false });
    pieces.push({ text: match[0], isFound: true });
    from = match.index + match[0].length;
  }
  if (from < text.length)
    pieces.push({ text: text.slice(from), isFound: false });
  return pieces;
}
