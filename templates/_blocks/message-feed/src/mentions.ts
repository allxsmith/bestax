import type { FeedPerson } from './types';

/** Where a mention links in the markdown, which the feed draws as a tag. */
export const MENTION = '#person-';

/** The address of one person's mention, which any id can go in. */
export const mentionOf = (id: string) =>
  MENTION +
  encodeURIComponent(id).replace(
    /[()]/g,
    bracket => `%${bracket.charCodeAt(0).toString(16)}`
  );

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * What finds a mention: `@` and a person's whole name, or their first name,
 * the longest first, and not inside a longer word.
 */
function mentionPattern(people: Pick<FeedPerson, 'name' | 'first'>[]) {
  const names = people
    .flatMap(person => [person.name, person.first])
    .sort((a, b) => b.length - a.length)
    .map(escape);
  return names.length
    ? new RegExp(
        `(?<![\\p{L}\\p{N}@/.])@(${names.join('|')})(?![\\p{L}\\p{N}])`,
        'gu'
      )
    : null;
}

const byName = (people: FeedPerson[], name: string) =>
  people.find(person => person.name === name) ??
  people.find(person => person.first === name);

// What keeps its words as they are: code, fenced or between backticks, a link
// someone wrote, and an address on its own.
const AS_IS =
  /(```[\s\S]*?(?:```|$)|~~~[\s\S]*?(?:~~~|$)|`[^`\n]*`|\[[^\]\n]*\]\([^)\n]*\)|<[^>\s]+>|https?:\/\/\S+)/;

/** The markdown with each mention as a link the feed draws as a tag. */
export function linkMentions(text: string, people: FeedPerson[]) {
  const pattern = mentionPattern(people);
  if (!pattern) return text;
  return text
    .split(AS_IS)
    .map((part, index) =>
      index % 2
        ? part
        : part.replace(pattern, (all, name: string) => {
            const person = byName(people, name);
            return person ? `[@${person.name}](${mentionOf(person.id)})` : all;
          })
    )
    .join('');
}

/** The ids of the people a message names. */
export function namedIn(text: string, people: FeedPerson[]) {
  const pattern = mentionPattern(people);
  if (!pattern) return [];
  const words = text
    .split(AS_IS)
    .filter((_, index) => index % 2 === 0)
    .join(' ');
  const ids = [...words.matchAll(pattern)].flatMap(
    ([, name]) => byName(people, name)?.id ?? []
  );
  return [...new Set(ids)];
}
