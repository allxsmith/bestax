/**
 * What the reader asked for: who it's for, how many pages, and as what. The
 * command line, the buttons, the keys and the address all say the same thing.
 */
import { OPENS, READERS, RESUME, type Who } from './resume';

export const EVERYONE: Who[] = ['everyone', ...READERS];
export const VIEWS = ['paper', 'man', 'log', 'json'] as const;
export type View = (typeof VIEWS)[number];

export interface Pick {
  who: Who;
  pages: 1 | 2;
  as: View;
}

/** The one of a list that someone means, however they wrote its capitals. */
const oneOf = <T extends string>(list: readonly T[], word: string | null) =>
  list.find(each => each.toLowerCase() === word?.toLowerCase());

/** Reads an address. */
export function pickOf(pathname: string, search: string): Pick {
  const params = new URLSearchParams(search);
  const who = params.get('for');
  const pages = params.get('pages');
  const as = pathname.replace(/^\/|\/$/g, '');
  return {
    who: oneOf(EVERYONE, who) ?? OPENS.who,
    pages: pages === '1' ? 1 : pages === '2' ? 2 : OPENS.pages,
    as: oneOf(VIEWS, as) ?? 'paper',
  };
}

/** Writes one, and leaves out what it opens on anyway. */
export function addressOf({ who, pages, as }: Pick, find = '') {
  const params = new URLSearchParams();
  if (who !== OPENS.who) params.set('for', who);
  if (pages !== OPENS.pages) params.set('pages', String(pages));
  if (find) params.set('find', find);
  const search = params.toString();
  return {
    pathname: as === 'paper' ? '/' : `/${as}`,
    search: search && `?${search}`,
  };
}

/** The command that asks for it. */
export const commandOf = ({ who, pages, as }: Pick) =>
  `resume --for ${who} --pages ${pages}${as === 'paper' ? '' : ` --as ${as}`}`;

export type Said =
  | { do: 'pick'; pick: Pick }
  | { do: 'find'; word: string }
  | { do: 'print' | 'help' | 'copy' }
  | { do: 'nothing'; why: string };

const nothing = (why: string): Said => ({ do: 'nothing', why });
const or = (words: readonly string[]) =>
  new Intl.ListFormat('en-US', { type: 'disjunction' }).format(words);

/** Reads what someone typed. A flag that's left out goes back to what the page opens on. */
export function read(line: string): Said {
  const words = line
    .trim()
    .replace(/^\$\s*/, '')
    .split(/[\s=]+/)
    .filter(Boolean);
  const first = words[0]?.toLowerCase() ?? '';
  if (['help', '?', 'man'].includes(first) && words.length === 1)
    return { do: 'help' };
  if (first === 'print') return { do: 'print' };
  if (first === 'copy') return { do: 'copy' };
  if (first === 'find')
    return words.length > 1
      ? { do: 'find', word: words.slice(1).join(' ') }
      : nothing('Find what? Try find rust');
  if (first === 'resume') words.shift();
  else if (!first.startsWith('-'))
    return nothing(
      first
        ? `No command called ${first}. Try resume, find, print, copy or help`
        : 'Type resume, or help for the keys'
    );

  const pick: Pick = { ...OPENS, as: 'paper' };
  while (words.length > 0) {
    const flag = words.shift()!.toLowerCase();
    const value = words[0]?.startsWith('-') ? '' : (words.shift() ?? '');
    if (flag === '--help' || flag === '-h') return { do: 'help' };
    if (flag === '--for') {
      const who = oneOf(EVERYONE, value);
      if (!who) return nothing(`--for takes ${or(EVERYONE)}`);
      pick.who = who;
    } else if (flag === '--pages') {
      if (value !== '1' && value !== '2')
        return nothing('--pages takes 1 or 2');
      pick.pages = value === '1' ? 1 : 2;
    } else if (flag === '--as') {
      const as = oneOf(VIEWS, value);
      if (!as) return nothing(`--as takes ${or(VIEWS)}`);
      pick.as = as;
    } else return nothing(`No ${flag} here. Try --for, --pages or --as`);
  }
  return { do: 'pick', pick };
}

/** Whether a line, a project or a talk makes it onto this one. */
export const isIn =
  ({ who, pages }: Pick) =>
  (cut: { for: readonly string[]; spare?: boolean }) =>
    (who === 'everyone' || cut.for.includes(who)) &&
    !(cut.spare && pages === 1);

/** How many lines of the resume this one leaves out. */
export function leftOut(pick: Pick) {
  const all = [
    ...RESUME.work.flatMap(job => job.lines),
    ...RESUME.projects,
    ...RESUME.talks,
  ];
  return all.length - all.filter(isIn(pick)).length;
}
