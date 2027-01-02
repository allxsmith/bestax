// Monday's two calls, which the agenda leads back to.
import type { CallScript, SpokenLine } from '../blocks/scripted-team';
import { corrow } from './earlier';

type Said = [who: string, from: number, to: number, text: string];

const linesOf = (id: string, said: Said[]): SpokenLine[] =>
  said.map(([who, from, to, text], k) => ({
    id: `${id}-${k + 1}`,
    who,
    from,
    to,
    text,
  }));

const WEEK: Said[] = [
  [
    'yusra',
    2,
    8,
    'Morning here, lunch there. Eleven days to launch, so one thing each.',
  ],
  [
    'greer',
    10,
    17,
    'The braced frame sat under sandbags all weekend and it’s still straight.',
  ],
  ['greer', 18, 24, 'The next one comes out of the jig tomorrow morning.'],
  [
    'ludo',
    26,
    33,
    'I’m drawing the wiring again, with the lights on the big battery.',
  ],
  [
    'mabry',
    35,
    41,
    'The teal is mixed. I’ll put a panel up tomorrow for anyone who wants to look.',
  ],
  [
    'perrin',
    43,
    49,
    'The printer can take the label this afternoon if it’s ready, Casey.',
  ],
  [
    'edda',
    51,
    58,
    'I’m on trains most of tomorrow. Dealers by phone, and back at three.',
  ],
  [
    'yusra',
    60,
    66,
    'Then that’s everyone. Same time next week, and it’ll be launch week.',
  ],
  ['joss', 68, 71, 'I’ll bring biscuits to that one.'],
];

const RACK: Said[] = [
  [
    'greer',
    2,
    9,
    'This is the long rack, braced under the seat tube, with four hundred pounds on it since Friday.',
  ],
  ['ludo', 11, 14, 'And what did it move?'],
  [
    'greer',
    15,
    21,
    'Nothing I can see by eye. I’ll measure the next one as it comes out of the jig.',
  ],
  [
    'joss',
    23,
    29,
    'Does the brace get in the way of the rear wheel? I have to get that on.',
  ],
  ['greer', 31, 36, 'No. There’s a finger’s width, and I have big fingers.'],
  ['ludo', 38, 44, 'The left side’s still open for my cable, so I’m happy.'],
  [
    'greer',
    46,
    52,
    'If it’s five millimeters or less tomorrow, that’s the rack we ship.',
  ],
  ['joss', 54, 57, 'I’ll count what’s on the shelf, then.'],
];

const together = (who: string[]) =>
  who.map((one, k) => ({ at: k, who: one, part: 'talking' as const }));

export const MONDAY: CallScript[] = [
  {
    id: 'week-start',
    title: 'Week start',
    minutes: 15,
    channel: 'haywain',
    openedBy: 'yusra',
    openedAt: corrow(11, 12, 0),
    ends: 74,
    lines: linesOf('week-start', WEEK),
    moves: [
      ...together([
        'yusra',
        'greer',
        'ludo',
        'mabry',
        'perrin',
        'edda',
        'joss',
      ]),
      { at: 3, who: 'casey', part: 'listening' },
    ],
    shares: [],
    hands: [],
    soundOnly: [],
  },
  {
    id: 'rack-results',
    title: 'Rack test results',
    minutes: 20,
    channel: 'frames',
    openedBy: 'greer',
    openedAt: corrow(11, 15, 0),
    ends: 60,
    lines: linesOf('rack-results', RACK),
    moves: [
      ...together(['greer', 'ludo', 'joss']),
      { at: 4, who: 'casey', part: 'listening' },
    ],
    shares: [],
    hands: [],
    soundOnly: [],
  },
];
