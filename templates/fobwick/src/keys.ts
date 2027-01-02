/** What the pages say about a key, all of it worked out from the key store's lists. */
import {
  finding,
  low,
  md,
  s,
  sum,
  team,
  wd,
  words,
} from './blocks/skelderby-world';
import { keyStore, type Effect, type Key, type Use } from './keyStore.ts';

const DAY = 24 * 60 * 60 * 1000;
/** After this many days without a use, turning it off would go unnoticed. */
const IDLE_DAYS = 30;

const dayOf = (day: Date) => Math.floor(day.getTime() / DAY);

const daysSince = (day: Date) => dayOf(keyStore.now()) - dayOf(day);

/** `Refund page` in the middle of a sentence. */
export const inside = (name: string) =>
  name.charAt(0).toLowerCase() + name.slice(1);

/** The day and time of something lately, as the words after "last used". */
export function when(iso: string) {
  const day = new Date(iso);
  const hour = day.getUTCHours();
  const time = `${hour % 12 || 12}:${String(day.getUTCMinutes()).padStart(2, '0')}\u00a0${hour < 12 ? 'AM' : 'PM'}`;
  const ago = daysSince(day);
  if (ago === 0) return `${time} today`;
  if (ago === 1) return `yesterday, ${time}`;
  return `${ago < 7 ? wd(day) : md(day)}, ${time}`;
}

const times = (count: number) =>
  count === 1 ? 'Once' : count === 2 ? 'Twice' : `${count} times`;

/** `38 times a day`, `Twice in 90 days`, or the words it came with. */
export function oftenOf({ often }: Use) {
  if (typeof often === 'string') return often;
  const { every } = often;
  return `${times(often.times)} ${every === '90 days' ? 'in' : 'a'} ${every}`;
}

/** Whether nothing has asked for it in so long that nobody would notice. */
export const isIdle = ({ lastUsed, isUnknown }: Use) =>
  !isUnknown && daysSince(new Date(lastUsed)) > IDLE_DAYS;

/** What stops with a use. For an unknown one, that's a question for whoever had the key. */
export const effectsOf = (key: Key, use: Use): Effect[] =>
  use.isUnknown
    ? [{ name: 'Nobody can say', who: `Ask the ${low(key.had)}` }]
    : use.effects;

/** How many things stop with the key: each use that hasn't moved, and what it does for people. */
export const countOf = (key: Key, moved: string[] = []) =>
  sum(
    key.uses
      .filter(use => !moved.includes(use.id) && !isIdle(use))
      .map(use => 1 + effectsOf(key, use).length)
  );

export const things = (count: number) =>
  count ? `${words(count)} ${s(count, 'thing')}` : 'Nothing';

export interface Step {
  title: string;
  text: string;
  /** The team or the person whose step it is. */
  who: string;
  /** The use that hangs from the new key once it's done. */
  moves?: string;
  isTurnOff?: boolean;
}

function moveOf(key: Key, use: Use): Pick<Step, 'title' | 'text'> {
  if (use.isUnknown)
    return {
      title: 'Find out what the unknown one is',
      text: `${use.name} used it ${inside(oftenOf(use))}. Ask the ${low(key.had)} people who’ve had the key.`,
    };
  if (isIdle(use)) {
    const month = new Date(use.lastUsed).toLocaleDateString('en-US', {
      month: 'long',
      timeZone: 'UTC',
    });
    return {
      title: `Retire or move the ${inside(use.name)}`,
      text: `It hasn’t run since ${month}. If it’s needed again, give it the new key.`,
    };
  }
  return {
    title: `Move the ${inside(use.name)}`,
    text: 'Give it the new key, then see it work once.',
  };
}

/** Every step from the old key to a new one, in the order that keeps things up. */
export function stepsOf(key: Key): Step[] {
  const who = team(key.team).name;
  return [
    {
      title: 'Make a new one',
      text: 'Same powers and no more. Keep it where keys are kept, not in a script.',
      who,
    },
    ...key.uses.map(use => ({ ...moveOf(key, use), who, moves: use.id })),
    {
      title: 'Wait a day',
      text: 'Nothing should use the old key. If something does, it’s one nobody knew about.',
      who,
    },
    {
      title: 'Turn the old one off',
      text: 'If something falls anyway, you can turn it back on within a day.',
      who: key.owner,
      isTurnOff: true,
    },
    {
      title: 'Take it out of where it was found',
      text: `${key.where}: ${key.place ?? `${low(key.had)} people have had it`}.`,
      who,
    },
  ];
}

export interface Progress {
  steps: Step[];
  /** How many of them are done. */
  done: number;
  /** The uses that hang from the new key. */
  moved: string[];
  /** Whether the old key is off. */
  isOff: boolean;
  isFinished: boolean;
}

export function progressOf(key: Key, steps = 0): Progress {
  const all = stepsOf(key);
  const done = Math.min(Math.max(steps, 0), all.length);
  const did = all.slice(0, done);
  return {
    steps: all,
    done,
    moved: did.flatMap(({ moves }) => moves ?? []),
    isOff: did.some(({ isTurnOff }) => isTurnOff),
    isFinished: done === all.length,
  };
}

/** The first key's page is the home page. */
export const pageOf = (id: string, keys: Key[]) =>
  id === keys[0]?.id ? '/' : `/keys/${id}`;

export const findingOf = (key: Key) => finding(key.finding);
