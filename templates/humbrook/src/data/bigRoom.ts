// The big room: what the hosts and the dealers say in it, and what running it
// changes: who comes up, who is muted, and the groups it splits into. Like the
// team's other calls it's written in advance, and everything here works a call
// out from the one before and what was done, so two windows always agree.
import type {
  CallScript,
  KeptThing,
  SpokenLine,
  TeamReplies,
} from '../blocks/scripted-team';
import { BIG, partsOfKey, type Act } from './agenda';
import { DEALERS, isDealer } from './dealers';

const ME = 'casey';

/** What the block gives for changing a call. */
export interface Tools {
  push: (call: CallScript, at: number, by: number) => CallScript;
  putIn: (
    call: CallScript,
    wanted: number,
    line: Pick<SpokenLine, 'id' | 'who' | 'text'>
  ) => { call: CallScript; from: number; to: number };
  speakingTime: (text: string) => number;
}

/** What a dealer puts a hand up to ask, and what they're told on the stage. */
interface Question {
  asks: string;
  who: string;
  text: string;
}

export const QUESTIONS: Record<string, Question> = {
  rowan: {
    asks: 'Can I hang my own panniers on the rack?',
    who: 'joss',
    text: 'You can. The rail’s the usual width, and there’s an eye at the bottom for the hook.',
  },
  'dealer-maren': {
    asks: 'Is there a second color at launch?',
    who: 'mabry',
    text: 'Only the teal at launch. If enough of you ask for another, I’m the one who’ll be mixing it.',
  },
  'dealer-tamsin': {
    asks: 'How do I get it off the van by myself?',
    who: 'joss',
    text: 'Take the battery off first. Then it’s sixty-two pounds, and it rolls down a plank.',
  },
  'dealer-hugo': {
    asks: 'Can my customers ride one before launch day?',
    who: 'mabry',
    text: 'You each get a morning with a show bike. Edda’s writing the list on a train as we speak.',
  },
  'dealer-nell': {
    asks: 'Do I need a special stand to work on it?',
    who: 'joss',
    text: 'No. It stands on its own two legs, and the brakes are all on the left.',
  },
};

type Piece = { who: string; text: string } | { asks: string };

/** The call in the order it goes if nobody running it does anything. */
const PIECES: Piece[] = [
  {
    who: 'mabry',
    text: 'Welcome, everyone. I’m Mabry, I do the paint, and there’s some on my gloves, so I won’t wave.',
  },
  {
    who: 'joss',
    text: 'Joss, in Saltern Bay. I’m on the vans, so ask me how it ships.',
  },
  {
    who: 'mabry',
    text: 'No slides, only questions. Put a hand up, or type it in Dealers.',
  },
  {
    who: 'mabry',
    text: 'Somebody always asks about the paint, so I’ll start there.',
  },
  {
    who: 'mabry',
    text: 'It’s three coats, and the last one is baked on, so a crate won’t scratch it.',
  },
  { asks: 'rowan' },
  {
    who: 'joss',
    text: 'While we’re on racks, there are two. The long one takes the crates, and the short one is for tight corners.',
  },
  { asks: 'dealer-maren' },
  {
    who: 'mabry',
    text: 'If you’d like to hold the teal, ask me for a panel. I cut them from what’s left over.',
  },
  { asks: 'dealer-tamsin' },
  {
    who: 'joss',
    text: 'It comes in one crate with the wheels on, and the key for the lid is taped to the side.',
  },
  { asks: 'dealer-hugo' },
  { asks: 'dealer-nell' },
  {
    who: 'mabry',
    text: 'We’re here until the half hour is up, so keep them coming.',
  },
];

/** What they say to something typed in Dealers, or said on the stage. */
const ANSWERS: TeamReplies = {
  topics: [
    {
      hears: ['color*', 'paint*', 'teal', 'scratch*', 'gray'],
      says: [
        {
          who: 'mabry',
          text: '{name}, teal only, and it’s tougher than it looks. I’ve been at a panel with a key.',
        },
        {
          who: 'mabry',
          text: 'The gray you’ve seen is the bare frame, {name}. It goes teal on Thursday.',
        },
      ],
    },
    {
      hears: ['weigh*', 'heavy', 'carr*', 'load*', 'lb', 'pounds'],
      says: [
        {
          who: 'greer',
          text: 'It carries four hundred pounds, {name}. I’ve had that much sand on it since Friday.',
        },
        {
          who: 'joss',
          text: 'It carries four hundred pounds, {name}, and weighs sixty-two without the battery.',
        },
      ],
    },
    {
      hears: ['deliver*', 'ship*', 'van*', 'crate*', 'arrive*', 'when'],
      says: [
        {
          who: 'joss',
          text: 'Launch day is Friday the twenty-second, {name}, and I’d like every crate at its shop the day before.',
        },
      ],
    },
    {
      hears: ['price*', 'cost*', 'margin*', 'terms', 'pay*', 'order*'],
      says: [
        {
          who: 'mabry',
          text: 'Same terms as the spring bikes, {name}. Perrin’s sheet has the numbers, and I only do paint.',
        },
      ],
    },
    {
      hears: ['brake*', 'wheel*', 'rack*', 'battery', 'lights', 'part*'],
      says: [
        {
          who: 'joss',
          text: 'They’re all parts I keep on the shelf, {name}, so you won’t wait for one.',
        },
      ],
    },
    {
      hears: ['pack', 'photo*', 'picture*'],
      says: [
        {
          who: 'mabry',
          text: 'The dealer pack comes Friday at noon, {name}, with pictures in it.',
        },
      ],
    },
  ],
  asked: [
    {
      who: 'mabry',
      text: 'I don’t know that one, {name}. I’ll ask, and the answer goes in Dealers.',
    },
    { who: 'joss', text: 'Good one, {name}. Let me go and measure it.' },
    { who: 'greer', text: 'I’d want to try it before I said, {name}.' },
  ],
  told: [
    { who: 'joss', text: 'That’s right.' },
    { who: 'mabry', text: 'What {name} said.' },
    { who: 'greer', text: 'I’ll sign that.' },
  ],
};

const partId = (who: string) => `${BIG}:ask-${who}`;
/** How long a hand is up before Mabry gets to it, in seconds. */
const HAND_WAITS = 50;
const SOON = 2.5;

/** The call as it goes when it opens at a moment, which the rest changes. */
export function bigRoom(
  openedAt: number,
  /** When Greer is out of the label call, in seconds from its opening. */
  greerAt: number,
  { speakingTime }: Pick<Tools, 'speakingTime'>
): CallScript {
  const lines: CallScript['lines'] = [];
  const hands: CallScript['hands'] = [];
  const moves: CallScript['moves'] = [
    { at: 0, who: 'mabry', part: 'talking' },
    { at: 0, who: 'joss', part: 'talking' },
    ...DEALERS.map(({ id }) => ({
      at: 0,
      who: id,
      part: 'listening' as const,
    })),
  ];
  let at = 3;
  const say = (id: string, who: string, text: string, gap = 1.5) => {
    const to = at + speakingTime(text);
    lines.push({ id, who, from: at, to, text });
    at = to + gap;
  };
  PIECES.forEach((piece, k) => {
    if ('who' in piece) {
      say(`${BIG}:said-${k + 1}`, piece.who, piece.text, 3);
      return;
    }
    const { asks: who } = piece;
    const question = QUESTIONS[who];
    const first = DEALERS.find(({ id }) => id === who)!.first;
    at += 5;
    hands.push({ who, from: Math.max(8, at - HAND_WAITS), to: at });
    say(`${partId(who)}-1`, 'mabry', `${first}, your hand’s up. Come and ask.`);
    moves.push({ at: at - 0.5, who, part: 'talking' });
    say(`${partId(who)}-2`, who, question.asks);
    say(`${partId(who)}-3`, question.who, question.text);
    moves.push({ at, who, part: 'listening' });
    at += 2;
  });
  const comes = Math.max(12, greerAt);
  if (comes < 1700) {
    moves.push({ at: comes, who: 'greer', part: 'talking' });
    lines.push({
      id: `${BIG}:greer`,
      who: 'greer',
      from: comes + 2,
      to: comes + 6,
      text: 'Hello. Greer, frames. We were choosing a label.',
      isFixed: true,
    });
  }
  const full = 30 * 60;
  lines.push({
    id: `${BIG}:bye`,
    who: 'mabry',
    from: full - 7,
    to: full - 1,
    text: 'That’s our time. The pack is with you Friday at noon.',
    isFixed: true,
  });
  return {
    id: BIG,
    title: 'Dealer questions',
    minutes: 30,
    channel: 'dealers',
    openedBy: 'mabry',
    openedAt,
    ends: full,
    lines: lines.sort((a, b) => a.from - b.from),
    moves,
    shares: [],
    hands,
    soundOnly: [],
    breaks: [],
    answers: ANSWERS,
    callsOn: {
      who: 'mabry',
      text: '{name}, I can see your hand. Come up whenever you’re ready.',
    },
  };
}

/** The call ending at another time, with its goodbye as long before that as it was. */
const endingAt = (call: CallScript, at: number, ends: number): CallScript => ({
  ...call,
  ends,
  lines: call.lines.map(line =>
    line.id === `${BIG}:bye` && line.from > at
      ? { ...line, from: ends - 7, to: ends - 1 }
      : line
  ),
});

/** What someone was saying at a moment stops there. */
const cutAt = (
  line: SpokenLine,
  who: readonly string[],
  at: number
): SpokenLine => {
  if (!who.includes(line.who) || line.from > at || line.to <= at) return line;
  const words = line.text.split(' ');
  const share = (at - line.from) / (line.to - line.from);
  const said = words.slice(0, Math.max(1, Math.ceil(words.length * share)));
  return { ...line, to: at, text: `${said.join(' ')}…` };
};

/** Takes a question still to come out of the call, and closes the gap. */
function withoutQuestion(
  call: CallScript,
  who: string,
  at: number,
  push: Tools['push']
) {
  const isIt = ({ id }: SpokenLine) => id.startsWith(`${partId(who)}-`);
  const own = call.lines.filter(isIt);
  const from = Math.min(...own.map(line => line.from));
  // It has begun, so it goes on as it is.
  if (!own.length || from <= at) return undefined;
  const to = Math.max(...own.map(line => line.to)) + 3.5;
  const rest = {
    ...call,
    lines: call.lines.filter(line => !isIt(line)),
    moves: call.moves.filter(move => move.who !== who || move.at <= at),
    hands: call.hands.filter(hand => hand.who !== who || hand.from <= at),
  };
  const kept = push(rest, to, from - to);
  // The half hour is as long as it was.
  return { ...kept, ends: call.ends };
}

const lower = (call: CallScript, who: string, at: number) => ({
  ...call,
  hands: call.hands.map(hand =>
    hand.who === who && hand.from <= at && hand.to > at
      ? { ...hand, to: at }
      : hand
  ),
});

function bringUp(call: CallScript, who: string, at: number, tools: Tools) {
  const comes = at + SOON;
  const up = (one: CallScript): CallScript => ({
    ...one,
    moves: [...one.moves, { at: comes, who, part: 'talking' as const }],
  });
  if (!isDealer(who)) return up(call);
  const question = QUESTIONS[who];
  const rest = question && withoutQuestion(call, who, at, tools.push);
  if (!rest) return call;
  const asks = tools.putIn(up(lower(rest, who, comes)), comes + 1, {
    id: `${partId(who)}-up`,
    who,
    text: question.asks,
  });
  const told = tools.putIn(asks.call, asks.to + 1, {
    id: `${partId(who)}-told`,
    who: question.who,
    text: question.text,
  });
  // The room closes when it would have, or once they've been told.
  return { ...told.call, ends: Math.max(call.ends, told.to + 1) };
}

/** Someone goes back to the audience, and Mabry says what was left to them. */
const sendDown = (call: CallScript, who: string, at: number): CallScript => ({
  ...call,
  lines: call.lines.flatMap(line => {
    if (line.who !== who || line.to <= at) return [line];
    if (line.from <= at) return [cutAt(line, [who], at)];
    return isDealer(who) || line.isFixed ? [] : [{ ...line, who: 'mabry' }];
  }),
  moves: [
    ...call.moves.filter(move => move.who !== who || move.at <= at),
    { at, who, part: 'listening' },
  ],
});

/** The least time someone who was muted takes to notice, in seconds. */
const NOTICES = 6;

/** Nobody is unmuted by a host: they are once they next speak. */
function mute(
  call: CallScript,
  who: readonly string[],
  at: number,
  { push }: Tools
): CallScript {
  let next: CallScript = {
    ...call,
    lines: call.lines.map(line => cutAt(line, who, at)),
  };
  for (const id of who) {
    const speaks = next.lines
      .filter(line => line.who === id && line.from > at && !line.isFixed)
      .sort((a, b) => a.from - b.from)[0]?.from;
    if (speaks !== undefined && speaks < at + NOTICES)
      next = push(next, speaks, at + NOTICES - speaks);
  }
  return { ...next, ends: call.ends };
}

/** What each lead says of their group once everyone's back. */
const BROUGHT_BACK: Record<string, string> = {
  mabry:
    'We’re back. Ours would like a card of real paint in every shop, and I said yes.',
  joss: 'Mine went through how the crate opens. Everyone can do it with one key.',
  greer: 'Mine all sat on the frame at once. It’s fine.',
};

function split(
  call: CallScript,
  asked: { groups: number; minutes: number },
  at: number,
  tools: Tools
): CallScript {
  // They're in groups, or on their way to them.
  if (call.breaks?.some(({ to }) => to > at)) return call;
  const { minutes } = asked;
  const groups = Math.min(asked.groups, mostGroups(call, at));
  const nth = (call.breaks ?? []).length + 1;
  const off = tools.putIn(call, at, {
    id: `${BIG}:off-${nth}`,
    who: 'mabry',
    text: `Off you go to your groups, then. We’re back here in ${minutes} minutes.`,
  });
  const from = off.to + 0.5;
  const to = from + minutes * 60;
  let next: CallScript = {
    ...tools.push(off.call, from, minutes * 60 + 1.5),
    breaks: [...(call.breaks ?? []), { from, to, into: groups }],
  };
  let after = to + 1.5;
  for (const lead of leadsOf(groups)) {
    const text =
      lead === ME ? '{name}, what did yours say?' : BROUGHT_BACK[lead];
    const put = tools.putIn(next, after, {
      id: `${BIG}:back-${nth}-${lead}`,
      who: lead === ME ? 'mabry' : lead,
      text,
    });
    next = put.call;
    after = put.to + 1;
  }
  return endingAt(next, at, call.ends + minutes * 60);
}

/** The break a call is in at a moment, if it's in one. */
export const breakAt = (call: Pick<CallScript, 'breaks'>, seconds: number) =>
  call.breaks?.find(({ from, to }) => from <= seconds && seconds < to);

/** The call after something was done in it. */
export function afterAct(
  call: CallScript,
  act: Act,
  at: number,
  tools: Tools
): CallScript {
  if (act.does === 'end') return { ...call, ends: at };
  if (call.id !== BIG) return call;
  const now = breakAt(call, at);
  switch (act.does) {
    case 'up':
      return now ? call : bringUp(call, act.who, at, tools);
    case 'down':
      return now || act.who === 'mabry' ? call : sendDown(call, act.who, at);
    case 'answer': {
      const rest = withoutQuestion(call, act.who, at, tools.push);
      return rest ? lower(rest, act.who, at) : call;
    }
    case 'mute':
      return now ? call : mute(call, act.who, at, tools);
    case 'split':
      return split(call, act, at, tools);
    case 'more':
      return now
        ? endingAt(tools.push(call, now.to, 120), at, call.ends + 120)
        : call;
    case 'back':
      if (!now || now.to <= at + 2) return call;
      return endingAt(
        tools.push(call, now.to, at + 2 - now.to),
        at,
        Math.max(call.minutes * 60, call.ends + at + 2 - now.to)
      );
    default:
      return call;
  }
}

/** Whether someone in the call is muted: nobody has heard them since. */
export function isMuted(
  call: Pick<CallScript, 'id' | 'openedAt' | 'lines'>,
  kept: readonly KeptThing[],
  who: string
) {
  const last = kept.findLast(({ key, value }) => {
    const { kind, id } = partsOfKey(key);
    const act = value as Act;
    return (
      kind === 'act' &&
      id === call.id &&
      act.does === 'mute' &&
      act.who.includes(who)
    );
  });
  if (!last) return false;
  const at = (last.at - call.openedAt) / 1000;
  return !call.lines.some(line => line.who === who && line.from > at);
}

/** What each group talks about. Whoever leads it is from Marrowby. */
const TABLES: Record<string, { name: string; table: string }> = {
  mabry: { name: 'Paint and colors', table: 'Whether the gray stays' },
  joss: { name: 'Vans and crates', table: 'How it comes out of the box' },
  greer: { name: 'The frame', table: 'What four hundred pounds looks like' },
  [ME]: { name: 'Price and orders', table: 'What a shop pays, and when' },
};

/** As many groups as there's someone to lead: a fourth is Greer's, once there. */
const mostGroups = ({ moves }: Pick<CallScript, 'moves'>, at: number) =>
  moves.some(move => move.who === 'greer' && move.at <= at) ? 4 : 3;

/** Who leads, for each number of groups. */
export const leadsOf = (groups: number) =>
  groups === 2
    ? ['mabry', ME]
    : groups === 3
      ? ['mabry', 'joss', ME]
      : ['mabry', 'joss', 'greer', ME];

/** Rowan and the others with a question of price come last, where the visitor leads. */
const SEATING = [...DEALERS.slice(1, 13), DEALERS[0], ...DEALERS.slice(13)];

export interface Group {
  /** Its lead's id. */
  id: string;
  name: string;
  table: string;
  dealers: string[];
}

/** The dealers shared out evenly, in the order they sit. */
export function groupsOf(groups: number): Group[] {
  const leads = leadsOf(groups);
  let from = 0;
  return leads.map((lead, k) => {
    const size =
      Math.floor(SEATING.length / leads.length) +
      (k < SEATING.length % leads.length ? 1 : 0);
    const dealers = SEATING.slice(from, from + size).map(({ id }) => id);
    from += size;
    return { id: lead, ...TABLES[lead], dealers };
  });
}

/** What's said in a group: by its lead, or by the nth dealer in it. */
const TALK: Record<string, [who: 'lead' | number, text: string][]> = {
  mabry: [
    [
      'lead',
      'So. The gray you’ve seen in the pictures is bare metal and primer.',
    ],
    [0, 'I like it, though. It looks like a tool.'],
    [1, 'My customers would call it unfinished.'],
    ['lead', 'They’d be right. It rusts.'],
    [2, 'Could the rack stay gray, and only the frame be teal?'],
    [
      'lead',
      'It could. I’d still have to paint it, so it would be gray paint.',
    ],
    [3, 'Then I’d want to see it next to the teal before I said.'],
    ['lead', 'I’ll cut you two panels. Hold them up in your window.'],
    [0, 'Can every shop have those? Mine will ask.'],
    ['lead', 'Every shop. I’m writing that down.'],
    [1, 'And touch-up paint, for the first scratch.'],
    ['lead', 'A small pot goes in the crate. It dries in an hour.'],
  ],
  joss: [
    ['lead', 'Right. The crate’s on its side, and the lid faces you.'],
    [0, 'Which way up is the bike in there?'],
    ['lead', 'Standing, with the wheels on. The bars are turned flat.'],
    [1, 'What do I open it with?'],
    ['lead', 'One key. It’s taped to the side, under the label.'],
    [2, 'And the crate? I’ve got a small yard.'],
    ['lead', 'It folds flat. Give it back to the next van.'],
    [3, 'How long does it take, the first time?'],
    ['lead', 'Twenty minutes. Ten once you’ve done it.'],
    [0, 'Does it come charged?'],
    [
      'lead',
      'Half. That’s the rule for vans. Plug it in while you have a tea.',
    ],
    [1, 'I can do that part already.'],
  ],
  greer: [
    ['lead', 'This is the frame with nothing on it. Go on, lean on it.'],
    [0, 'It doesn’t move.'],
    ['lead', 'It moves four millimeters, with four hundred pounds on it.'],
    [1, 'What was it before?'],
    ['lead', 'Seven. I didn’t like seven.'],
    [2, 'Is that the long rack or the short one?'],
    ['lead', 'The long one. The short one barely notices.'],
    [3, 'Can I show people this on the shop floor?'],
    ['lead', 'Put six of them on it. That’s what I’d do.'],
  ],
  [ME]: [
    [
      0,
      'There you are, {name}. We were just asking what a shop pays, and when.',
    ],
  ],
};

/** What the visitor's own group says back, in turn. */
const BACK: [who: number, text: string][] = [
  [1, 'That’s clearer than the last one I signed.'],
  [2, 'And if a customer changes their mind?'],
  [3, 'Good. I can explain that at the counter.'],
  [0, 'Could I take a second one later, on the same terms?'],
  [1, 'That’s what I came for. Thank you.'],
];

export interface GroupLine {
  id: string;
  /** Who says it, or nothing for what everyone is told. */
  who?: string;
  text: string;
  /** When, in milliseconds since the epoch. */
  at: number;
  isNote?: boolean;
}

/** What a break of the room holds for whoever runs it. */
export interface Split {
  groups: Group[];
  /** The group the visitor is in, if they went to one. */
  inside?: string;
  /** What was said in it while they were there, and what every group was told. */
  heard: GroupLine[];
  /** What every group was told so far. */
  told: GroupLine[];
}

/**
 * The groups at a moment. A group's words are only for those in it, so a host
 * who looks in hears what's said while they're there and nothing before it.
 */
export function splitAt(
  call: Pick<CallScript, 'id' | 'openedAt' | 'breaks'>,
  kept: readonly KeptThing[],
  now: number,
  { first, speakingTime }: { first: string } & Pick<Tools, 'speakingTime'>
): Split | undefined {
  const pause = breakAt(call, (now - call.openedAt) / 1000);
  if (!pause) return undefined;
  const from = call.openedAt + pause.from * 1000;
  const acts = kept.flatMap(({ key, value, at }) => {
    const { kind, id } = partsOfKey(key);
    return kind === 'act' && id === call.id && at <= now
      ? [{ act: value as Act, at, key }]
      : [];
  });
  const groups = groupsOf(pause.into ?? 3);
  const during = acts.filter(({ at }) => at >= from);
  const named = (text: string) => text.replaceAll('{name}', first);

  const told = during.flatMap(({ act, at, key }): GroupLine[] =>
    act.does === 'tell' ? [{ id: key, text: act.text, at, isNote: true }] : []
  );
  const looks = during.flatMap(({ act, at }) =>
    act.does === 'look' ? [{ group: act.group, at }] : []
  );
  const inside = looks.at(-1)?.group;
  const group = groups.find(({ id }) => id === inside);
  if (!group) return { groups, heard: [], told };

  /** The stretches the visitor spent in this group. */
  const stays = looks.flatMap(({ group: to, at }, k) =>
    to === group.id ? [{ from: at, to: looks[k + 1]?.at ?? Infinity }] : []
  );
  const isHeard = (at: number) =>
    stays.some(stay => stay.from <= at && at < stay.to);
  const isMine = group.id === ME;
  const lines: GroupLine[] = [];
  // Theirs waits for them, and the others start as the room splits.
  let at = (isMine ? stays[0].from : from) + 2000;
  (TALK[group.id] ?? []).forEach(([who, text], k) => {
    lines.push({
      id: `${group.id}-${from}-${k}`,
      who: who === 'lead' ? group.id : group.dealers[who],
      text: named(text),
      at,
    });
    at += (speakingTime(text) + 5) * 1000;
  });
  if (isMine) {
    const mine = during.filter(({ act }) => act.does === 'say');
    mine.forEach(({ act, at: when, key }, k) => {
      if (act.does !== 'say') return;
      lines.push({ id: key, who: ME, text: act.text, at: when });
      const back = BACK[k];
      if (back)
        lines.push({
          id: `${key}-back`,
          who: group.dealers[back[0]],
          text: back[1],
          at: when + 3500,
        });
    });
  }
  const notes = stays.map((stay, k): GroupLine => ({
    id: `in-${group.id}-${k}`,
    text: isMine
      ? 'You’re here. Everyone in the group can see that you came.'
      : `You came in. Everyone in the group can see that you’re here.`,
    at: stay.from,
    isNote: true,
  }));
  return {
    groups,
    inside: group.id,
    told,
    heard: [
      ...notes,
      ...lines.filter(line => line.at <= now && isHeard(line.at)),
      ...told.filter(line => isHeard(line.at)),
    ].sort((a, b) => a.at - b.at),
  };
}
