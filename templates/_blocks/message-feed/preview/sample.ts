import type {
  FeedCall,
  FeedLine,
  FeedMessage,
  FeedPerson,
} from './blocks/message-feed';

/** One fixed moment: Tuesday, January 12, 2027, 1:17 PM in Corrow. */
export const NOW = Date.UTC(2027, 0, 12, 18, 17, 15);
export const TIME_ZONE = 'America/New_York';
const at = (day: number, hour: number, minute: number) =>
  Date.UTC(2027, 0, day, hour + 5, minute);

export const PEOPLE: FeedPerson[] = [
  ['casey', 'Casey Miller', 'Design and launches, Corrow'],
  ['greer', 'Greer Renwick', 'Frames, Corrow'],
  ['perrin', 'Perrin Tollefsen', 'Orders, Saltern Bay'],
  ['edda', 'Edda Marchbank', 'Dealers, Corrow'],
  ['ludo', 'Ludo Pellham', 'Electrics, Saltern Bay'],
  ['yusra', 'Yusra Kestner', 'Operations, Saltern Bay'],
  ['mabry', 'Mabry Lowell', 'Paint, Corrow'],
  ['joss', 'Joss Birdwell', 'Parts and vans, Saltern Bay'],
].map(([id, name, about]) => ({ id, name, about, first: name.split(' ')[0] }));

export const READ_UP_TO = at(12, 12, 5);

export const MESSAGES: FeedMessage[] = [
  {
    id: 'pack',
    who: 'yusra',
    at: at(11, 16, 42),
    text: 'Dealers want the launch pack by noon Friday, Corrow time. That leaves us Tuesday, Wednesday and Thursday.',
    reactions: [
      { emoji: '👍', who: ['greer', 'casey', 'perrin', 'edda'] },
      { emoji: '⏰', who: ['joss'] },
    ],
  },
  {
    id: 'frame',
    who: 'greer',
    at: at(12, 11, 8),
    text: 'First frame with the longer rack is out of the jig. Loaded to 400 lb it twists 4 mm. The last one twisted 7.',
  },
  {
    id: 'stand',
    who: 'greer',
    at: at(12, 11, 9),
    text: 'Here it is on the stand, before paint.',
    attachments: [
      {
        kind: 'picture',
        picture: 'bicycle',
        alt: 'A long cargo bicycle on a work stand, before paint',
      },
    ],
    reactions: [
      { emoji: '🎉', who: ['ludo', 'casey', 'joss', 'mabry', 'edda'] },
      { emoji: '🔧', who: ['ludo', 'perrin'] },
    ],
  },
  {
    id: 'wiring',
    who: 'ludo',
    at: at(12, 11, 31),
    text: 'New wiring drawing. The lights run off the main battery now, so there’s one switch instead of two.',
    attachments: [
      { kind: 'file', name: 'haywain-wiring.pdf', size: 2_400_000 },
    ],
  },
  {
    id: 'r1',
    thread: 'wiring',
    who: 'greer',
    at: at(12, 11, 38),
    text: 'One switch is better. Where does the rear light plug in now?',
  },
  {
    id: 'r2',
    thread: 'wiring',
    who: 'ludo',
    at: at(12, 11, 41),
    text: 'Under the rack, left side. The plug only fits one way.',
  },
  {
    id: 'r3',
    thread: 'wiring',
    who: 'joss',
    at: at(12, 11, 52),
    text: 'Same plug as the spring bikes? I have sixty of those.',
  },
  {
    id: 'r4',
    thread: 'wiring',
    who: 'ludo',
    at: at(12, 12, 2),
    text: 'Same plug. Keep twenty back for me.',
  },
  {
    id: 'limit',
    who: 'ludo',
    at: at(12, 12, 48),
    text: 'Speed limit for the test bike. Load this into the controller **before** you ride it.',
    attachments: [
      {
        kind: 'code',
        name: 'controller.ini',
        language: 'ini',
        code: '# Haywain test bike\nassist_limit_mph = 20\nwalk_mode_mph = 3\ncut_when_braking = true\n',
      },
    ],
  },
  {
    id: 'sample',
    who: 'mabry',
    at: at(12, 12, 55),
    text: '@Casey Miller the teal sample is dry. It looks greener under the shop lights than it did on screen. Can you come and see it?',
    reactions: [{ emoji: '👀', who: ['greer'] }],
  },
  {
    id: 'along',
    who: 'mabry',
    at: at(12, 13, 16) + 41_000,
    text: 'Reading along from the paint room. The bigger weight line gets my vote.',
  },
  {
    id: 'box',
    who: 'joss',
    at: at(12, 13, 16) + 58_000,
    text: 'Keep it on the box, though. People ask me for it every week.',
    quotes: 'l7',
  },
];

const LINES: [number, string, string][] = [
  [
    3,
    'perrin',
    'Thanks for picking up. The printer needs a yes by two, Corrow time, so this is only about the label.',
  ],
  [12, 'greer', 'I’ve got the proof here on the bench, next to a real box.'],
  [18, 'perrin', 'How does the small type hold up?'],
  [
    22,
    'greer',
    'It goes muddy below six points. I’d take the weight line up one size.',
  ],
  [30, 'yusra', 'What do we lose to make the room?'],
  [34, 'perrin', 'The web address. It’s on the box already, twice.'],
  [
    44,
    'yusra',
    'Then drop it from the label, and the weight line gets its room.',
  ],
  [62, 'perrin', 'Let me show you both versions.'],
  [
    68,
    'perrin',
    'On the left is what we sent. On the right, the weight line is up one size and the frame number moves to the edge.',
  ],
  [
    81,
    'edda',
    'Sorry, just found a seat. Is this the label for the dealers as well?',
  ],
  [88, 'perrin', 'Same label, yes.'],
];

export const SPOKEN: FeedLine[] = LINES.map(([from, who, text], index) => ({
  id: `l${index + 1}`,
  who,
  from,
  text,
}));

/** The call as it stands with `said` lines over and the next one under way. */
export function callAt(said: number, isLive = true): FeedCall {
  const next = SPOKEN[said];
  return {
    title: 'Label proof',
    minutes: 5,
    channel: 'Haywain launch',
    openedBy: 'perrin',
    openedAt: at(12, 13, 16),
    isLive,
    seconds: next ? next.from + 7 : 95,
    people: [
      { who: 'greer', part: 'talking' },
      { who: 'perrin', part: 'talking' },
      { who: 'yusra', part: 'talking' },
      { who: 'ludo', part: 'listening' },
      { who: 'casey', part: 'reading' },
      { who: 'mabry', part: 'reading' },
    ],
    members: ['perrin', 'greer', 'yusra', 'edda', 'ludo', 'casey', 'mabry'],
    lines: [
      ...SPOKEN.slice(0, said),
      ...(next && isLive
        ? [
            {
              ...next,
              isOver: false,
              heard: next.text.split(' ').slice(0, 14).join(' '),
            },
          ]
        : []),
    ],
    shares: [
      { id: 'labels', who: 'perrin', what: 'the two labels', from: 62.5 },
    ],
  };
}
