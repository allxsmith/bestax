/** Something the search can find: a page, or a part of one. */
export interface SearchEntry {
  /** The router path, `/guides/retries` or `/guides/retries#jitter`. */
  to: string;
  title: string;
  /** The heading its results go under, such as "Guides". */
  group: string;
  /** A line about it, which shows under the title and is searched too. */
  text?: string;
  /** The page's own words. A match in them shows the words around it. */
  body?: string;
  /** Words it is found by that it doesn't say, such as "cron" for "Schedules". */
  keywords?: string[];
  /** A Font Awesome name. */
  icon?: string;
  /** At the end of its row, such as the section it sits in. */
  hint?: string;
}

export interface SearchHit {
  entry: SearchEntry;
  /** The line to show: the entry's own, or the words around the match. */
  text?: string;
}

/** Lowercased, with a curly apostrophe as the straight one a keyboard types. */
const fold = (words: string): string =>
  words.toLowerCase().replace(/[‘’]/g, "'");

/**
 * The words a question is asked with, which say nothing about its answer.
 * They're English: a site in another language has its own.
 */
const SMALL_WORDS = new Set(
  (
    "a an and are at be by can can't could did do does for from had has have " +
    "how i i'd i'm i've if in is it it's me my of on or our should that the " +
    "there this to was we what what's when where which who why will with " +
    'would you your'
  ).split(' ')
);

/** The words of a query, folded, without the marks a sentence has. */
const wordsOf = (query: string): string[] => {
  const typed = fold(query).split(/\s+/).filter(Boolean);
  const words = typed
    .map(word => word.replace(/[?!.,;:]+$/, ''))
    .filter(Boolean);
  return words.length ? words : typed;
};

/** The words of a query that say what it's about, or all of a query without any. */
export const termsOf = (query: string): string[] => {
  const words = wordsOf(query);
  const telling = words.filter(word => !SMALL_WORDS.has(word));
  return telling.length ? telling : words;
};

/** Small words that make another word a different one, as "in" does "check". */
const PARTICLES = new Set(['at', 'by', 'for', 'from', 'in', 'of', 'on', 'to']);

/** The pairs in a query such as "check in", which a title can have too. */
const pairsOf = (query: string): string[] => {
  const words = wordsOf(query);
  return words.flatMap((word, at) =>
    !SMALL_WORDS.has(word) && PARTICLES.has(words[at + 1])
      ? [`${word} ${words[at + 1]}`]
      : []
  );
};

/** The words around the first match of any term, cut at spaces. */
function around(words: string, terms: string[]): string | undefined {
  const lower = fold(words);
  const found = terms.map(term => lower.indexOf(term)).filter(at => at >= 0);
  if (!found.length) return undefined;
  const at = Math.min(...found);
  const from = at <= 40 ? 0 : words.lastIndexOf(' ', at - 30) + 1;
  const to = words.indexOf(' ', at + 60);
  return (
    (from > 0 ? '…' : '') +
    words.slice(from, to < 0 ? undefined : to) +
    (to < 0 ? '' : '…')
  );
}

/** How well one word matches, lower first, or -1 where it doesn't. */
function rankOf(entry: SearchEntry, term: string): number {
  const title = fold(entry.title);
  if (title.startsWith(term)) return 0;
  if (title.includes(term)) return 1;
  if (entry.keywords?.some(word => fold(word).includes(term))) return 2;
  if (fold(entry.text ?? '').includes(term)) return 3;
  if (fold(entry.body ?? '').includes(term)) return 4;
  return -1;
}

/**
 * The entries that have every word of the query but its small ones. Where
 * none do, the ones that have the most come first, down to those with half
 * as many. None has fewer than a third of them, so a search about something
 * else finds nothing. Of two with as many, a title that is the query is
 * first, then one with a pair of its words such as "check in", then a match
 * in a title, the keywords, the line, and the page's own words. It runs in
 * the page. For a site too big for that, swap it for your search service and
 * keep the shape of what it returns.
 */
export function searchEntries(
  entries: SearchEntry[],
  query: string
): SearchHit[] {
  const terms = termsOf(query);
  if (!terms.length) return [];
  const asked = terms.join(' ');
  const pairs = pairsOf(query);
  const rankIn = (title: string, ranks: number[]) => {
    if (termsOf(title).join(' ') === asked) return -2;
    // "Check-in" is "check in" to whoever types it.
    const words = ` ${wordsOf(title.replace(/-/g, ' ')).join(' ')} `;
    if (pairs.some(pair => words.includes(` ${pair} `))) return -1;
    return ranks.reduce((sum, rank) => sum + rank, 0) / ranks.length;
  };
  const found = entries.flatMap(entry => {
    const ranks = terms.map(term => rankOf(entry, term));
    const has = ranks.filter(rank => rank >= 0);
    if (!has.length) return [];
    // The words around a match only where nothing shorter has it.
    const deep = terms.filter((_, at) => ranks[at] === 4);
    return [
      {
        count: has.length,
        rank: rankIn(entry.title, has),
        hit: { entry, text: around(entry.body ?? '', deep) ?? entry.text },
      },
    ];
  });
  const most = Math.max(0, ...found.map(({ count }) => count));
  const least =
    most === terms.length ? most : Math.max(most / 2, terms.length / 3);
  return found
    .filter(({ count }) => count >= least)
    .sort((a, b) => b.count - a.count || a.rank - b.rank)
    .map(({ hit }) => hit);
}
