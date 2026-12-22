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

/** The words of a query, folded, each of which a hit has to have. */
export const termsOf = (query: string): string[] =>
  fold(query).split(/\s+/).filter(Boolean);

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
 * The entries that have every word of the query, the best matches first:
 * in the title, then the keywords, the line, and the page's own words. It
 * runs in the page. For a site too big for that, swap it for your search
 * service and keep the shape of what it returns.
 */
export function searchEntries(
  entries: SearchEntry[],
  query: string
): SearchHit[] {
  const terms = termsOf(query);
  if (!terms.length) return [];
  return entries
    .flatMap(entry => {
      const ranks = terms.map(term => rankOf(entry, term));
      if (ranks.includes(-1)) return [];
      // The words around a match only where nothing shorter has it.
      const deep = terms.filter((_, at) => ranks[at] === 4);
      return [
        {
          rank: ranks.reduce((sum, rank) => sum + rank, 0) / ranks.length,
          hit: {
            entry,
            text: around(entry.body ?? '', deep) ?? entry.text,
          },
        },
      ];
    })
    .sort((a, b) => a.rank - b.rank)
    .map(({ hit }) => hit);
}
