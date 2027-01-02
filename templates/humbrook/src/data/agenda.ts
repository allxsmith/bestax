// The calls planned ahead: the team's week, and what the visitor adds to it.
// What a visitor plans, asks and does is kept in the visit by the names here,
// and the rules below say what each has to look like to be taken.
import type {
  CallScript,
  EarlierMessage,
  KeptThing,
  TeamReplies,
} from '../blocks/scripted-team';
import { directId } from './direct';
import { corrow } from './earlier';

/** The seat the visitor takes, as in script.ts. */
const ME = 'casey';

export interface Planned {
  /** The id of the call it opens as. */
  id: string;
  title: string;
  minutes: number;
  /** Where it's read, or nothing for one only its people can read. */
  channel: string;
  /** Everyone asked. Whoever hosts it comes first. */
  who: string[];
  /** Who can start it early. */
  hosts: string[];
  /** When it's planned for, in milliseconds since the epoch. */
  at: number;
  room?: string;
  /** A stage and an audience, in place of a few people. */
  isBig?: boolean;
  /** When the visitor put it on the agenda, for one of theirs. */
  plannedAt?: number;
}

/** The big room's call. */
export const BIG = 'dealer-questions';

/** What the week held as the day started. Monday's two are in pastCalls.ts. */
export const AGENDA: Planned[] = [
  {
    id: BIG,
    title: 'Dealer questions',
    minutes: 30,
    channel: 'dealers',
    who: ['mabry', ME, 'joss', 'greer'],
    hosts: ['mabry', ME],
    at: corrow(12, 14, 0),
    isBig: true,
  },
  {
    id: 'pack-last-look',
    title: 'Dealer pack, last look',
    minutes: 10,
    channel: 'dealers',
    who: ['edda', ME],
    hosts: ['edda'],
    at: corrow(12, 16, 15),
  },
  {
    id: 'crates-and-labels',
    title: 'Crates and labels',
    minutes: 15,
    channel: 'paint',
    who: ['joss', ME, 'mabry'],
    hosts: ['joss'],
    at: corrow(13, 13, 0),
  },
  {
    id: 'on-the-van',
    title: 'What goes on the van',
    minutes: 15,
    channel: 'orders',
    who: ['perrin', 'joss', 'yusra', ME],
    hosts: ['perrin'],
    at: corrow(14, 12, 30),
  },
  {
    id: 'cups-down',
    title: 'Cups down',
    minutes: 30,
    channel: 'tea-break',
    who: ['mabry', 'greer', 'perrin', 'yusra', 'ludo', 'joss', ME],
    hosts: ['mabry'],
    at: corrow(15, 16, 0),
  },
];

/** A call the visitor planned, as it's kept. */
export interface KeptPlan {
  title: string;
  minutes: number;
  channel: string;
  who: string[];
  at: number;
  room: string;
}

/** The days the visitor asked about, as they're kept. */
export interface KeptPoll {
  title: string;
  minutes: number;
  channel: string;
  who: string[];
  /** When it would start on each day. */
  days: number[];
  /** When the answers are wanted by. */
  by: number;
}

/** What someone running a call does in it. */
export type Act =
  | { does: 'end' | 'more' | 'back' }
  | { does: 'mute'; who: string[] }
  | { does: 'up' | 'down' | 'answer'; who: string }
  | { does: 'split'; groups: number; minutes: number }
  | { does: 'tell'; text: string }
  /** Goes to a group, or with none back to all of them. */
  | { does: 'look'; group?: string }
  /** Says something in the group they're in. */
  | { does: 'say'; text: string };

export const planKey = (id: string) => `plan:${id}`;
/** That a planned call is off. The plan stays, with what was said of it. */
export const offKey = (id: string) => `off:${id}`;
export const pollKey = (id: string) => `poll:${id}`;
export const startKey = (call: string) => `start:${call}`;
export const seatKey = (call: string) => `seat:${call}`;
export const absentKey = (call: string) => `absent:${call}`;
export const nudgeKey = (poll: string, who: string) => `nudge:${poll}:${who}`;
/** Each thing done in a call is kept by a name of its own. */
export const actKey = (call: string, id: string) => `act:${call}:${id}`;

/** The longest a call or a day asked about can be, in minutes. */
export const MINUTES_MAX = 120;

/** A new name for a call or a question, whatever else was made that moment. */
export const newId = (kind: 'plan' | 'poll') =>
  `${kind}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** A name's kind and what it's about: "start" and "dealer-questions". */
export const partsOfKey = (key: string) => {
  const [kind, id = '', rest = ''] = key.split(':');
  return { kind, id, rest };
};

const isText = (value: unknown, most = 200): value is string =>
  typeof value === 'string' && value.trim() !== '' && value.length <= most;
const isNumber = (value: unknown, least: number, most: number) =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= least &&
  value <= most;
const isList = (value: unknown, is: (one: unknown) => boolean, most: number) =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.length <= most &&
  value.every(is);

const isMoment = (value: unknown) =>
  isNumber(value, Date.UTC(2027, 0, 1), Date.UTC(2028, 0, 1));
const fields = (value: unknown) =>
  (typeof value === 'object' && value !== null ? value : {}) as Record<
    string,
    unknown
  >;

const isAct = (value: unknown) => {
  const act = fields(value);
  switch (act.does) {
    case 'end':
    case 'more':
    case 'back':
      return true;
    case 'mute':
      return isList(act.who, one => isText(one), 30);
    case 'up':
    case 'down':
    case 'answer':
      return isText(act.who);
    case 'split':
      return isNumber(act.groups, 2, 4) && isNumber(act.minutes, 1, 15);
    case 'tell':
    case 'say':
      return isText(act.text, 2000);
    case 'look':
      return act.group === undefined || isText(act.group);
    default:
      return false;
  }
};

/** Whether someone runs a call: one they planned, or one they're a host of. */
export const isHost = (call: string, who: string) =>
  call.startsWith('plan-')
    ? who === ME
    : (AGENDA.find(({ id }) => id === call)?.hosts.includes(who) ?? false);

/**
 * Whether the visit takes something by this name: only what this file can
 * read, from someone at Marrowby, and what runs a call only from its hosts. A
 * guest can read, ask and put a hand up, which the team itself keeps.
 */
export function accepts(
  { key, value, who }: KeptThing,
  /** The people, the channels, and who is a guest. */
  known: {
    people: readonly string[];
    channels: readonly string[];
    guests: readonly string[];
  }
): boolean {
  if (known.guests.includes(who)) return false;
  const { kind, id, rest } = partsOfKey(key);
  const it = fields(value);
  const isAbout = () =>
    isText(it.title, 80) &&
    isNumber(it.minutes, 5, MINUTES_MAX) &&
    (it.channel === '' || known.channels.includes(it.channel as string)) &&
    isList(it.who, one => known.people.includes(one as string), 20);
  switch (kind) {
    case 'plan':
      return (
        id.startsWith('plan-') &&
        isAbout() &&
        isMoment(it.at) &&
        typeof it.room === 'string'
      );
    case 'poll':
      return (
        id !== '' &&
        isAbout() &&
        isList(it.days, isMoment, 10) &&
        isMoment(it.by)
      );
    case 'off':
      return value === true && id.startsWith('plan-');
    case 'start':
      return value === true && isHost(id, who);
    case 'seat':
      return value === 'audience' || (value === 'host' && isHost(id, who));
    case 'absent':
      return typeof value === 'boolean';
    case 'nudge':
      return value === true;
    case 'act':
      return rest !== '' && isHost(id, who) && isAct(value);
    default:
      return false;
  }
}

/** The planned calls that are off. */
export const offIn = (kept: readonly KeptThing[]) =>
  new Set(
    kept.flatMap(({ key }) => {
      const { kind, id } = partsOfKey(key);
      return kind === 'off' ? [id] : [];
    })
  );

/** The calls planned, the visitor's among them, the soonest first. */
export function plansIn(kept: readonly KeptThing[]): Planned[] {
  const off = offIn(kept);
  const mine = kept.flatMap(({ key, value, who, at: plannedAt }): Planned[] => {
    const { kind, id } = partsOfKey(key);
    if (kind !== 'plan' || off.has(id)) return [];
    const plan = value as KeptPlan;
    return [{ ...plan, id, who: [who, ...plan.who], hosts: [who], plannedAt }];
  });
  return [...AGENDA, ...mine].sort((a, b) => a.at - b.at);
}

/** When each call was started ahead of its time. */
export const startsIn = (kept: readonly KeptThing[]) =>
  new Map(
    kept.flatMap(({ key, at }) => {
      const { kind, id } = partsOfKey(key);
      return kind === 'start' ? [[id, at] as const] : [];
    })
  );

/** When someone who's away as the day starts is back. */
export const BACK_AT: Record<string, number> = { edda: corrow(12, 15, 0) };

const HELLOS: Record<string, string> = {
  greer: 'Here. Both hands free, for once.',
  perrin: 'I’m here, with the order book and a tea.',
  yusra: 'Here. I’ll keep an eye on the clock.',
  ludo: 'Here. Let me shut the shed door.',
  joss: 'Here, standing up.',
  mabry: 'Here. Mind the paint.',
  edda: 'Here, and on a chair that doesn’t move.',
};
const HELLO = 'Here.';

/** How soon a call someone is due in keeps them from starting another. */
export const SOON_ENOUGH = 300_000;

export interface Speech {
  speakingTime: (text: string) => number;
}

/**
 * What a planned call is like once it opens. Whoever is free comes at once and
 * whoever is still in another call after it. The visitor isn't put in it.
 */
export function callOfPlan(
  plan: Planned,
  {
    openedAt,
    others,
    replies,
    first,
    speakingTime,
  }: Speech & {
    openedAt: number;
    /** The calls before it, and the team's own that are still to come. */
    others: readonly CallScript[];
    replies?: TeamReplies;
    /** What the team calls the visitor. */
    first: string;
  }
): CallScript {
  const full = plan.minutes * 60;
  /** When someone is free, after the calls they're in and any that follow soon. */
  const freeAt = (who: string) => {
    let free = Math.max(openedAt, BACK_AT[who] ?? 0);
    for (const call of [...others].sort((a, b) => a.openedAt - b.openedAt)) {
      const over = call.openedAt + call.ends * 1000;
      if (
        over > free &&
        call.openedAt < free + SOON_ENOUGH &&
        call.moves.some(move => move.who === who && move.part === 'talking')
      )
        free = over;
    }
    return (free - openedAt) / 1000;
  };
  const comers = plan.who
    .filter(who => who !== ME)
    .map((who, k) => {
      const free = freeAt(who);
      return { who, at: free ? free + 6 + k * 4 : 1 + k * 3 };
    })
    .filter(({ at }) => at < full - 20)
    .sort((a, b) => a.at - b.at);
  let at = 0;
  const lines: CallScript['lines'] = [];
  const say = (who: string, text: string, from: number) => {
    const start = Math.max(at, from);
    at = start + speakingTime(text) + 1;
    const id = `${plan.id}:said-${lines.length + 1}`;
    lines.push({ id, who, from: start, to: at - 1, text });
  };
  const isMine = plan.hosts.includes(ME);
  comers.forEach(({ who, at: comes }, k) => {
    const title = plan.title.replace(/[.?!]+$/, '');
    const isHosting = who === plan.hosts[0];
    say(who, HELLOS[who] ?? HELLO, comes + 2);
    if (k === 0)
      say(
        who,
        isMine
          ? `So: ${title}. Where do we start, ${first}?`
          : isHosting
            ? `Right. ${title}, and then back to work.`
            : 'We’ll start with who’s here.',
        0
      );
  });
  const last = comers.at(-1)?.who;
  if (last)
    lines.push({
      id: `${plan.id}:bye`,
      who: last,
      from: full - 5,
      to: full - 1,
      text: 'That’s our time.',
      isFixed: true,
    });
  return {
    id: plan.id,
    title: plan.title,
    minutes: plan.minutes,
    channel: plan.channel,
    isPrivate: plan.channel === '',
    openedBy: plan.hosts[0],
    openedAt,
    ends: full,
    lines,
    moves: [
      // Whoever was asked can read one that's private.
      ...(plan.channel === '' && plan.who.includes(ME)
        ? [{ at: 0, who: ME, part: 'reading' as const }]
        : []),
      ...comers.map(({ who, at: comes }) => ({
        at: comes,
        who,
        part: 'talking' as const,
      })),
    ],
    shares: [],
    hands: [],
    soundOnly: [],
    answers: {
      topics: replies?.topics ?? [],
      asked: comers.map(({ who }) => ({
        who,
        text: 'I don’t know, {name}. I’ll find out and write it down for you.',
      })),
      told: comers.map(({ who }, k) => ({
        who,
        text: ['That works for me.', 'Yes. Let’s do it that way.', 'Agreed.'][
          k % 3
        ],
      })),
    },
  };
}

/** "a", "b and c" as the channel reads who a call is with. */
const named = (names: string[]) =>
  new Intl.ListFormat('en-US', { type: 'conjunction' })
    .format(names)
    .replace(', and ', ' and ');

/** A message in the channel for each call planned and each question of days. */
export function messagesOf(
  kept: readonly KeptThing[],
  nameOf: (id: string) => string
): EarlierMessage[] {
  return kept.flatMap(({ key, value, who, at }): EarlierMessage[] => {
    const { kind, id } = partsOfKey(key);
    if (kind === 'plan') {
      const plan = value as KeptPlan;
      if (!plan.channel) return [];
      return [
        {
          id: `about-${id}`,
          channel: plan.channel,
          who,
          at,
          text: `I’ve planned a call with ${named(plan.who.map(nameOf))}.`,
        },
      ];
    }
    if (kind === 'off') {
      const plan = kept.find(one => one.key === planKey(id))?.value as
        KeptPlan | undefined;
      return plan?.channel
        ? [
            {
              id: `off-${id}`,
              channel: plan.channel,
              who,
              at,
              text: `${plan.title} is off. I’ll find another time if we still need it.`,
            },
          ]
        : [];
    }
    if (kind === 'absent') {
      const plan = AGENDA.find(one => one.id === id);
      return plan && !plan.hosts.includes(who)
        ? [
            {
              id: `absent-${id}`,
              channel: directId(plan.hosts[0]),
              who,
              at,
              text: value
                ? `I can’t make it to ${plan.title}. Tell me how it goes.`
                : `I can make it to ${plan.title} after all.`,
            },
          ]
        : [];
    }
    if (kind === 'poll') {
      const poll = value as KeptPoll;
      return [
        {
          id: `about-${id}`,
          channel: poll.channel,
          who,
          at,
          text: `${named(poll.who.map(nameOf))}, which of these days suits you?`,
        },
      ];
    }
    return [];
  });
}
