/**
 * Marrowby Cycles, an invented maker of cargo bikes with two workshops, at
 * 1:17 PM in one and 10:17 AM in the other on Tuesday, January 12, 2027. The
 * label call opened a minute before. The people, the places and the bikes are
 * all made up.
 */
import type {
  CallScript,
  EarlierMessage,
  TeamDoor,
  TeamReplies,
  TeamScript,
} from './types';

const START = Date.UTC(2027, 0, 12, 18, 17, 0);
const OPENED = START - 60_000;

/** A time on the day in the first workshop, which is five hours behind UTC. */
const corrow = (day: number, hour: number, minute: number) =>
  Date.UTC(2027, 0, day, hour + 5, minute);

/** What the people in the label call say to a visitor, out loud. */
const aloud: TeamReplies = {
  topics: [
    {
      hears: ['weigh*', 'heavy', 'heavi*', 'lb', 'pounds', 'battery'],
      says: [
        {
          who: 'greer',
          text: '{name}’s asking what the bike weighs. Sixty-two pounds, without the battery.',
        },
        {
          who: 'greer',
          text: 'And four hundred is what it carries, {name}, not what it weighs. That’s why the line has to be clear.',
        },
      ],
    },
    {
      hears: ['address', 'web', 'website', 'site', 'missing', 'drop*'],
      says: [
        {
          who: 'perrin',
          text: 'The web address stays on the box, {name}. It’s only off the label.',
        },
      ],
    },
    {
      hears: ['print*', 'late', 'two', 'deadline', 'proof', 'when'],
      says: [
        {
          who: 'perrin',
          text: 'They hold the press for us until two, {name}. Corrow time, not mine.',
        },
      ],
    },
    {
      hears: ['color*', 'teal', 'paint*', 'green*'],
      says: [
        {
          who: 'greer',
          text: '{name}’s asking about the color. It’s the same teal as the frame, and I’ve held them together.',
        },
      ],
    },
    {
      hears: ['number', 'edge', 'read*', 'size', 'small', 'big*', 'font'],
      says: [
        {
          who: 'greer',
          text: 'I can read it at arm’s length, {name}, and I’m not wearing the good glasses.',
        },
      ],
    },
    {
      hears: ['dealer*', 'shop*', 'launch*', 'friday', 'pack'],
      says: [
        {
          who: 'yusra',
          text: 'Yes, {name}, the dealers get the same label. The pack goes out Friday at noon.',
        },
      ],
    },
  ],
  asked: [
    {
      who: 'yusra',
      text: 'Good question, {name}. I don’t know, so I’m writing it on the wall.',
    },
    { who: 'perrin', text: 'I’ll ask the printer that, {name}. They’re next.' },
    { who: 'greer', text: 'I’d want to measure it before I said, {name}.' },
  ],
  told: [
    { who: 'yusra', text: 'Thanks, {name}. That helps.' },
    { who: 'greer', text: 'Agreed.' },
    { who: 'perrin', text: 'Noted, {name}. In pen.' },
  ],
};

const call: CallScript = {
  id: 'label-proof',
  title: 'Label proof',
  minutes: 5,
  channel: 'haywain',
  openedBy: 'perrin',
  openedAt: OPENED,
  ends: 230,
  lines: [
    {
      id: 'said-1',
      who: 'perrin',
      from: 3,
      to: 11,
      text: 'Thanks for picking up. The printer needs a yes by two, Corrow time, so this is only about the label.',
    },
    {
      id: 'said-2',
      who: 'greer',
      from: 12,
      to: 17,
      text: 'I’ve got the proof here on the bench, next to a real box.',
    },
    {
      id: 'said-3',
      who: 'perrin',
      from: 18,
      to: 21,
      text: 'How does the small type hold up?',
    },
    {
      id: 'said-4',
      who: 'greer',
      from: 22,
      to: 28,
      text: 'It goes muddy below six points. I’d take the weight line up one size.',
    },
    {
      id: 'said-5',
      who: 'yusra',
      from: 30,
      to: 33,
      text: 'What do we lose to make the room?',
    },
    {
      id: 'said-6',
      who: 'perrin',
      from: 34,
      to: 39,
      text: 'The web address. It’s on the box already, twice.',
    },
    {
      id: 'said-7',
      who: 'yusra',
      from: 44,
      to: 50,
      text: 'Then drop it from the label, and the weight line gets its room.',
    },
    {
      id: 'said-8',
      who: 'perrin',
      from: 62,
      to: 65,
      text: 'Let me show you both versions.',
    },
    {
      id: 'said-9',
      who: 'perrin',
      from: 68,
      to: 79,
      text: 'On the left is what we sent. On the right, the weight line is up one size and the frame number moves to the edge.',
    },
    {
      id: 'said-10',
      who: 'edda',
      from: 81,
      to: 86,
      text: 'Sorry, just found a seat. Is this the label for the dealers as well?',
    },
    {
      id: 'said-11',
      who: 'perrin',
      from: 88,
      to: 90,
      text: 'Same label, yes.',
    },
    {
      id: 'said-12',
      who: 'edda',
      from: 92,
      to: 100,
      text: 'Good. They only look at two things, the weight and the frame number, so I like the right one.',
    },
    {
      id: 'said-13',
      who: 'yusra',
      from: 103,
      to: 107,
      text: 'Is there anything the rules say we have to print?',
    },
    {
      id: 'said-14',
      who: 'yusra',
      from: 109,
      to: 111,
      text: 'Ludo, your hand’s up.',
    },
    {
      id: 'said-15',
      who: 'ludo',
      from: 112,
      to: 119,
      text: 'The battery rating. It has to sit next to the charging socket, not on this label.',
    },
    {
      id: 'said-16',
      who: 'greer',
      from: 121,
      to: 124,
      text: 'So it isn’t taking any room here.',
    },
    {
      id: 'said-17',
      who: 'ludo',
      from: 125,
      to: 129,
      text: 'Right. I’ll send you the wording after this.',
    },
    {
      id: 'said-18',
      who: 'edda',
      from: 132,
      to: 137,
      text: 'We’re going into a tunnel, so you might lose my picture.',
      loud: 0.5,
    },
    {
      id: 'said-19',
      who: 'yusra',
      from: 140,
      to: 142,
      text: 'We can still hear you.',
    },
    {
      id: 'said-20',
      who: 'perrin',
      from: 145,
      to: 151,
      text: 'The right one, then. Last call before I say yes to the printer.',
    },
    {
      id: 'said-21',
      who: 'greer',
      from: 153,
      to: 156,
      text: 'Give me a minute with the ruler first.',
      loud: 0.6,
    },
    {
      id: 'said-22',
      who: 'greer',
      from: 164,
      to: 170,
      text: 'The frame number clears the fold by four millimeters. That’s enough.',
    },
    {
      id: 'said-23',
      who: 'edda',
      from: 173,
      to: 176,
      text: 'And I’m back. Yes from me.',
    },
    { id: 'said-24', who: 'yusra', from: 178, to: 180, text: 'Yes from me.' },
    {
      id: 'said-25',
      who: 'perrin',
      from: 182,
      to: 188,
      text: 'I’ll tell them now. New labels are on the van Thursday.',
    },
    {
      id: 'said-26',
      who: 'greer',
      from: 191,
      to: 198,
      text: 'Can they hold ten back for the show bikes? I’d like to put those on by hand.',
    },
    {
      id: 'said-27',
      who: 'perrin',
      from: 200,
      to: 204,
      text: 'I’ll ask. Ten, off the roll.',
    },
    {
      id: 'said-28',
      who: 'yusra',
      from: 207,
      to: 214,
      text: 'So that’s the right-hand label, no web address, ten held back for the show.',
    },
    {
      id: 'said-29',
      who: 'ludo',
      from: 216,
      to: 219,
      text: 'And the battery wording goes by the socket.',
    },
    {
      id: 'said-30',
      who: 'yusra',
      from: 221,
      to: 225,
      text: 'Thanks, everyone. We said five minutes.',
    },
    {
      id: 'said-31',
      who: 'perrin',
      from: 226,
      to: 230,
      text: 'And it was four.',
      late: 'Nearly.',
    },
  ],
  moves: [
    { at: 0, who: 'perrin', part: 'talking' },
    { at: 1, who: 'greer', part: 'talking' },
    { at: 2, who: 'yusra', part: 'talking' },
    { at: 4, who: 'ludo', part: 'listening' },
    { at: 6, who: 'casey', part: 'reading' },
    { at: 9, who: 'mabry', part: 'reading' },
    { at: 80, who: 'edda', part: 'talking' },
    { at: 111, who: 'ludo', part: 'talking' },
    { at: 181, who: 'mabry' },
  ],
  shares: [{ who: 'perrin', what: 'The two labels', from: 62, to: 151 }],
  hands: [{ who: 'ludo', from: 105, to: 111 }],
  soundOnly: [{ who: 'edda', from: 137, to: 172 }],
  answers: aloud,
  callsOn: { who: 'yusra', text: '{name}, your hand’s up. Go ahead.' },
};

// Nobody else can read it, so what they say isn't written down here either.
const between: CallScript = {
  id: 'between-two',
  title: 'A word before three',
  minutes: 3,
  channel: 'front-desk',
  isPrivate: true,
  afterCall: true,
  openedBy: 'yusra',
  openedAt: START + 205_000,
  ends: 95,
  lines: [],
  moves: [
    { at: 0, who: 'yusra', part: 'talking' },
    { at: 0, who: 'greer', part: 'talking' },
  ],
  shares: [],
  hands: [],
  soundOnly: [],
};

/** How each of them answers a knock. */
const doors: Record<string, TeamDoor> = {
  greer: {
    now: 'Come in. I’ve put the file down, so you have both my ears.',
    soon: 'I’m in a call just now. Give me ten minutes and I’ll knock on your door.',
    writing: 'Loud in here. Put it in writing and I’ll read it at the bench.',
    bye: 'That’s our time. Back to the jig.',
  },
  edda: {
    now: 'Hello! I’m in the doorway of the train, so talk fast.',
    soon: 'I’m in a call already, seat and all. Ten minutes and I’ll knock.',
    writing:
      'No signal worth talking on. Put it in writing and it’ll reach me.',
    bye: 'That’s time. Tunnel coming.',
  },
  mabry: {
    now: 'Hi! Gloves off, door open. What is it?',
    soon: 'I’m in a call. Ten minutes, then I’ll knock.',
    writing:
      'The gun’s full, so I can’t stop. Write it down and I’ll answer between coats.',
    bye: 'That’s our time. Gloves back on.',
  },
  perrin: {
    now: 'Hello, yes, I’m here. The kettle’s on, don’t mind it.',
    soon: 'I’m in a call. Give me ten minutes and I’ll knock on yours.',
    writing:
      'I’m on the other line with a customer. Write to me and I’ll answer here.',
    bye: 'That’s our time. Nice to hear you.',
  },
  yusra: {
    now: 'You have me, and the whole room. Go on.',
    soon: 'I’m in a call. Ten minutes, and then I’m yours.',
    writing:
      'I’m running between rooms. Put it in writing and I won’t forget it.',
    bye: 'That’s what we said, so I’ll let you go.',
  },
  ludo: {
    now: 'Come in, mind the cables.',
    soon: 'I still owe this call an answer. Ten minutes, then I’ll knock.',
    writing:
      'I’ve a soldering iron in one hand. Write it and I’ll read it with the other.',
    bye: 'Time’s up. The iron’s hot anyway.',
  },
  joss: {
    now: 'You caught me sitting down. What do you need?',
    soon: 'I’m in a call, believe it or not. Ten minutes.',
    writing:
      'Both hands full of boxes. Put it in writing and I’ll read it between vans.',
    bye: 'That’s time. The next van won’t load itself.',
  },
};

const earlier: EarlierMessage[] = [
  {
    id: 'launch-pack',
    channel: 'haywain',
    who: 'yusra',
    at: corrow(11, 16, 42),
    text: 'Dealers want the launch pack by noon Friday, Corrow time. That leaves us Tuesday, Wednesday and Thursday.',
    reactions: [
      { emoji: '👍', who: ['greer', 'casey', 'ludo', 'perrin'] },
      { emoji: '⏰', who: ['joss'] },
    ],
  },
  {
    id: 'first-frame',
    channel: 'haywain',
    who: 'greer',
    at: corrow(12, 11, 8),
    text: 'First frame with the longer rack is out of the jig. Loaded to 400 lb it twists 4 mm. The last one twisted 7.',
  },
  {
    id: 'on-the-stand',
    channel: 'haywain',
    who: 'greer',
    at: corrow(12, 11, 8),
    text: 'Here it is on the stand, before paint.',
    attachments: [
      {
        kind: 'picture',
        picture: 'haywain-frame',
        alt: 'A cargo bike with a long rear rack on a workshop stand, not yet painted',
      },
    ],
    reactions: [
      { emoji: '🎉', who: ['casey', 'perrin', 'ludo', 'mabry', 'yusra'] },
      { emoji: '🔧', who: ['joss', 'ludo'] },
    ],
  },
  {
    id: 'wiring',
    channel: 'haywain',
    who: 'ludo',
    at: corrow(12, 11, 31),
    text: 'New wiring drawing. The lights run off the main battery now, so there’s one switch instead of two.',
    attachments: [
      { kind: 'file', name: 'haywain-wiring.pdf', size: 2_400_000 },
    ],
  },
  {
    id: 'wiring-1',
    channel: 'haywain',
    thread: 'wiring',
    who: 'greer',
    at: corrow(12, 11, 38),
    text: 'One switch is better. Where does the rear light plug in now?',
  },
  {
    id: 'wiring-2',
    channel: 'haywain',
    thread: 'wiring',
    who: 'ludo',
    at: corrow(12, 11, 41),
    text: 'Under the rack, left side. The plug only fits one way.',
  },
  {
    id: 'wiring-3',
    channel: 'haywain',
    thread: 'wiring',
    who: 'joss',
    at: corrow(12, 11, 52),
    text: 'Same plug as the spring bikes? I have sixty of those.',
  },
  {
    id: 'wiring-4',
    channel: 'haywain',
    thread: 'wiring',
    who: 'ludo',
    at: corrow(12, 12, 2),
    text: 'Same plug. Keep twenty back for me.',
  },
  {
    id: 'speed-limit',
    channel: 'haywain',
    who: 'ludo',
    at: corrow(12, 12, 48),
    text: 'Speed limit for the test bike. Load this into the controller **before** you ride it.',
    attachments: [
      {
        kind: 'code',
        name: 'controller.ini',
        language: 'ini',
        code: '# Haywain test bike\nassist_limit_mph = 20\nwalk_mode_mph = 3\ncut_when_braking = true',
      },
    ],
  },
  {
    id: 'teal-sample',
    channel: 'haywain',
    who: 'mabry',
    at: corrow(12, 12, 55),
    text: '@Casey Miller the teal sample is dry. It looks greener under the shop lights than it did on screen. Can you come and see it?',
    reactions: [{ emoji: '👀', who: ['greer'] }],
  },
  {
    id: 'label-vote',
    channel: 'haywain',
    who: 'mabry',
    at: OPENED + 41_000,
    text: 'Reading along from the paint room. The bigger weight line gets my vote.',
  },
  {
    id: 'keep-address',
    channel: 'haywain',
    who: 'joss',
    at: OPENED + 58_000,
    quotes: 'said-7',
    text: 'Keep it on the box, though. People ask me for it every week.',
  },
  {
    id: 'desk-visitors',
    channel: 'front-desk',
    who: 'yusra',
    at: corrow(12, 12, 20),
    text: 'Two people from the city’s bike library are in Corrow at three. Someone friendly at the door, please.',
    reactions: [{ emoji: '👋', who: ['greer'] }],
  },
  {
    id: 'jig-free',
    channel: 'frames',
    who: 'greer',
    at: corrow(12, 11, 15),
    text: 'The long jig is free until four. After that it’s mine.',
  },
  {
    id: 'masking-tape',
    channel: 'paint',
    who: 'mabry',
    at: corrow(12, 12, 31),
    text: '@Casey Miller I masked the head badge by eye. Tell me if it sits too low.',
  },
  {
    id: 'rims-in',
    channel: 'wheels',
    who: 'joss',
    at: corrow(12, 10, 44),
    text: 'Forty rims in, two bent. I’ve sent the two back.',
  },
  {
    id: 'morning-orders',
    channel: 'orders',
    who: 'perrin',
    at: corrow(12, 12, 40),
    text: 'Two more Haywain orders this morning, both with the long rack.',
  },
  {
    id: 'show-list',
    channel: 'dealers',
    who: 'edda',
    at: corrow(12, 10, 5),
    text: 'Eleven dealers have said yes to the launch. Three more are thinking about it.',
  },
  {
    id: 'biscuit-tin',
    channel: 'tea-break',
    who: 'yusra',
    at: corrow(12, 12, 10),
    text: 'There are ginger biscuits in the Saltern Bay kitchen. There were, anyway.',
    reactions: [{ emoji: '🍪', who: ['joss', 'perrin'] }],
  },
];

const replies: Record<string, TeamReplies> = {
  haywain: {
    topics: [
      {
        hears: ['label*', 'proof', 'print*', 'sticker*', 'type'],
        says: [
          {
            who: 'mabry',
            text: 'The new ones go on after the clear coat, so nothing about the paint has to wait for them.',
            react: { who: 'greer', emoji: '👍' },
          },
          {
            who: 'joss',
            text: 'I’ll use up the old labels on spare parts. They’re still right for those.',
          },
        ],
      },
      {
        hears: [
          'weight',
          'weigh*',
          'heavy',
          'heavi*',
          'lb',
          'pounds',
          'load*',
          'carr*',
        ],
        says: [
          {
            who: 'greer',
            text: 'It carries 400 lb, and that’s with the longer rack. I’ve had sandbags on it since Friday.',
            react: { who: 'ludo', emoji: '💪' },
          },
          {
            who: 'joss',
            text: 'The bike itself is 62 lb without the battery. I put it on the parcel scale.',
          },
        ],
      },
      {
        hears: ['paint*', 'teal', 'color*', 'sample*', 'green*'],
        says: [
          {
            who: 'mabry',
            text: 'Come by the paint room before four, while there’s daylight to see it in.',
            react: { who: 'greer', emoji: '👀' },
          },
        ],
      },
      {
        hears: [
          'batter*',
          'wir*',
          'light*',
          'charg*',
          'switch*',
          'speed*',
          'motor*',
        ],
        says: [
          {
            who: 'ludo',
            text: 'It’s in the wiring drawing from this morning, second page. Ask me if it isn’t clear.',
          },
          {
            who: 'ludo',
            text: 'I’ll try it on the test bike this afternoon and post what it does.',
            react: { who: 'greer', emoji: '👍' },
          },
        ],
      },
      {
        hears: ['launch*', 'friday', '22nd', 'ready', 'dealer*', 'pack'],
        says: [
          {
            who: 'yusra',
            text: 'We’re on time for the 22nd. The dealer pack is the only thing I’m watching.',
            react: { who: 'greer', emoji: '👍' },
          },
          {
            who: 'edda',
            text: 'Send me your pages by Thursday night and I’ll have the pack out Friday morning.',
          },
        ],
      },
      {
        hears: ['hi', 'hello', 'hey', 'morning', 'afternoon'],
        says: [
          {
            who: 'mabry',
            text: 'Hello! You’re just in time, they’re choosing the label for the crate.',
          },
        ],
      },
      {
        hears: ['thank*', 'thanks', 'great', 'lovely', 'nice'],
        says: [
          {
            who: 'greer',
            text: 'It’s a good bike. That helps.',
            react: { who: 'joss', emoji: '🚲' },
          },
        ],
      },
    ],
    asked: [
      {
        who: 'yusra',
        text: 'Good question. I’ll put it on the launch list and get you an answer by the end of today.',
      },
      {
        who: 'greer',
        text: 'I’d have to look at the bike to say. Give me until three.',
      },
    ],
    told: [
      {
        who: 'yusra',
        text: 'Thanks, I’ve added that to the launch notes.',
        react: { who: 'mabry', emoji: '👍' },
      },
      {
        who: 'joss',
        text: 'Good to know before I pack anything.',
      },
    ],
  },
  'front-desk': {
    topics: [
      {
        hears: ['visit*', 'tour*', 'guest*', 'door', 'coming', 'library'],
        says: [
          {
            who: 'greer',
            text: 'I’ll meet them at the door. There are clean aprons on the second hook.',
            react: { who: 'yusra', emoji: '🙏' },
          },
        ],
      },
      {
        hears: ['parcel*', 'package*', 'deliver*', 'van*', 'post', 'mail'],
        says: [
          {
            who: 'joss',
            text: 'It’ll be on the four o’clock van. Leave it by the roller door with a name on it.',
          },
        ],
      },
      {
        hears: ['key*', 'lock*', 'alarm*', 'open*', 'clos*'],
        says: [
          {
            who: 'yusra',
            text: 'Spare keys are in the desk, top drawer. Write your name in the book, please.',
          },
        ],
      },
      {
        hears: ['hi', 'hello', 'hey', 'morning', 'afternoon'],
        says: [
          {
            who: 'yusra',
            text: 'Hello! The kettle’s on if you’re coming past.',
          },
        ],
      },
    ],
    asked: [
      {
        who: 'yusra',
        text: 'I’ll find out and leave a note on the desk for you.',
      },
      {
        who: 'greer',
        text: 'Ask whoever has the desk after two. It’s in the book.',
      },
    ],
    told: [
      {
        who: 'yusra',
        text: 'Written in the desk book, so the afternoon shift will see it.',
        react: { who: 'greer', emoji: '👍' },
      },
      { who: 'joss', text: 'Seen. I’ll tell the drivers.' },
    ],
  },
  frames: {
    topics: [
      {
        hears: ['jig*', 'bench', 'slot'],
        says: [
          {
            who: 'greer',
            text: 'You can have the long jig until four. Put the stops back where you found them.',
            react: { who: 'ludo', emoji: '👍' },
          },
        ],
      },
      {
        hears: ['weld*', 'tube*', 'steel', 'joint*', 'braz*'],
        says: [
          {
            who: 'greer',
            text: 'The new tube takes heat faster, so go shorter on each pass. I’ve marked a test piece.',
          },
        ],
      },
      {
        hears: ['twist*', 'bend*', 'bent', 'crack*', 'stiff*', 'test*'],
        says: [
          {
            who: 'greer',
            text: 'Four millimeters with 400 lb on it. I’d worry at eight.',
            react: { who: 'joss', emoji: '👏' },
          },
        ],
      },
      {
        hears: ['bracket*', 'mount*', 'hole*', 'rack*'],
        says: [
          {
            who: 'ludo',
            text: 'Leave me a hole for the light cable, six millimeters, under the rack.',
            react: { who: 'greer', emoji: '👍' },
          },
        ],
      },
    ],
    asked: [
      {
        who: 'greer',
        text: 'Bring it to the bench and we’ll measure it. I don’t trust the drawing for that one.',
      },
      {
        who: 'greer',
        text: 'Let me finish this joint and I’ll come and look.',
      },
    ],
    told: [
      {
        who: 'greer',
        text: 'Noted. I’ll chalk it on the board above the jig.',
      },
      {
        who: 'ludo',
        text: 'Good. That gives me room for the cable.',
      },
    ],
  },
  paint: {
    topics: [
      {
        hears: ['teal', 'green*', 'color*', 'sample*', 'shade*', 'blue*'],
        says: [
          {
            who: 'mabry',
            text: 'I can take it a touch bluer. Two drops, then we look at it by the window again.',
            react: { who: 'greer', emoji: '🎨' },
          },
          {
            who: 'mabry',
            text: 'I’ve kept every sample with a number on the back. Tell me the number you like.',
          },
        ],
      },
      {
        hears: ['badge*', 'low', 'high', 'mask*', 'logo*'],
        says: [
          {
            who: 'mabry',
            text: 'Easy to move while it’s only tape. I’ll take it up a finger’s width.',
          },
        ],
      },
      {
        hears: ['dry*', 'coat*', 'wet', 'long', 'when', 'ready'],
        says: [
          {
            who: 'mabry',
            text: 'An hour between coats, and don’t lean on it before tomorrow.',
            react: { who: 'joss', emoji: '🫣' },
          },
        ],
      },
      {
        hears: ['label*', 'sticker*', 'decal*'],
        says: [
          {
            who: 'perrin',
            text: 'Labels are with the printer today. They go on after your clear coat.',
          },
        ],
      },
    ],
    asked: [
      {
        who: 'mabry',
        text: 'Come and see it in the booth. A screen won’t tell you.',
      },
      {
        who: 'mabry',
        text: 'I’ll spray a card and leave it on your desk to look at.',
      },
    ],
    told: [
      {
        who: 'mabry',
        text: 'Got it. I’ll write it on the tin so I don’t forget.',
      },
      {
        who: 'greer',
        text: 'Good. The next frame will be with you by Thursday.',
      },
    ],
  },
  wheels: {
    topics: [
      {
        hears: ['brake*', 'pad*', 'disc*', 'stop*', 'squeal*'],
        says: [
          {
            who: 'joss',
            text: 'Bed them in first. Ten slow stops, then ten hard ones, and the noise goes.',
            react: { who: 'ludo', emoji: '👍' },
          },
        ],
      },
      {
        hears: ['spoke*', 'rim*', 'hub*', 'true', 'wobbl*'],
        says: [
          {
            who: 'joss',
            text: 'Hang it on the stand by the window. I’ll true it after lunch.',
          },
        ],
      },
      {
        hears: ['tire*', 'tube*', 'puncture*', 'flat*', 'pressure'],
        says: [
          {
            who: 'joss',
            text: 'Fifty pounds in the back with a load, forty without. It’s on the sidewall too.',
          },
        ],
      },
    ],
    asked: [
      {
        who: 'joss',
        text: 'I’ll count what’s on the shelf and tell you within the hour.',
      },
      {
        who: 'greer',
        text: 'Joss will know. There’s a drawer for everything over there.',
      },
    ],
    told: [
      { who: 'joss', text: 'Right. I’ll put two aside with your name on.' },
      {
        who: 'greer',
        text: 'Good, then I can hang that bike on the stand this week.',
      },
    ],
  },
  orders: {
    topics: [
      {
        hears: [
          'haywain*',
          'ready',
          'before',
          'launch*',
          '22nd',
          'soon*',
          'early',
          'earlier',
          'rush',
        ],
        says: [
          {
            who: 'greer',
            text: 'Yes, if paint starts Thursday. I’ll hold the second frame for it.',
            react: { who: 'perrin', emoji: '👍' },
          },
          {
            who: 'mabry',
            text: 'I can start paint on Thursday if the frame is here by nine.',
            react: { who: 'greer', emoji: '👍' },
          },
        ],
      },
      {
        hears: ['rack*', 'basket*', 'box*', 'seat*', 'extra*', 'option*'],
        says: [
          {
            who: 'joss',
            text: 'Nine long racks left on the shelf. I’ll put your name on one.',
            react: { who: 'perrin', emoji: '👍' },
          },
        ],
      },
      {
        hears: ['ship*', 'deliver*', 'van*', 'late', 'where', 'track*'],
        says: [
          {
            who: 'joss',
            text: 'Next van out is Thursday morning. Give me the order number and it’s on it.',
          },
        ],
      },
      {
        hears: [
          'price*',
          'pay*',
          'paid',
          'cost*',
          'refund*',
          'deposit*',
          'invoice*',
        ],
        says: [
          {
            who: 'perrin',
            text: 'The deposit holds the price for sixty days. I’ll send the customer the page.',
          },
        ],
      },
      {
        hears: ['cancel*', 'chang*', 'swap*'],
        says: [
          {
            who: 'perrin',
            text: 'Fine until the frame is painted. After that I’ll have to call them.',
          },
        ],
      },
    ],
    asked: [
      {
        who: 'perrin',
        text: 'I’ll check the order book and come back to you before three.',
      },
      {
        who: 'yusra',
        text: 'Put the order number here and one of us will chase it.',
      },
    ],
    told: [
      {
        who: 'perrin',
        text: 'Added to the order book. Thanks for putting it here.',
        react: { who: 'yusra', emoji: '👍' },
      },
      { who: 'joss', text: 'Okay, I’ll pick the parts for it this afternoon.' },
    ],
  },
  dealers: {
    topics: [
      {
        hears: ['pack', 'photo*', 'picture*', 'brochure*', 'page*'],
        says: [
          {
            who: 'edda',
            text: 'The pack goes out Friday at noon, Corrow time. Photos are the last thing I’m short of.',
            react: { who: 'yusra', emoji: '⏰' },
          },
        ],
      },
      {
        hears: ['test*', 'ride*', 'demo*', 'show', 'try'],
        says: [
          {
            who: 'edda',
            text: 'Every dealer gets a morning with a show bike. I’m writing the list on the train.',
          },
        ],
      },
      {
        hears: ['price*', 'margin*', 'discount*', 'order*', 'stock*'],
        says: [
          {
            who: 'perrin',
            text: 'Same terms as the spring bikes. I’ll send Edda the sheet, so it’s there for the launch.',
            react: { who: 'edda', emoji: '👍' },
          },
        ],
      },
    ],
    asked: [
      {
        who: 'edda',
        text: 'I’ll ask them this week and tell you what they say, good or bad.',
      },
      { who: 'yusra', text: 'Edda has the dealer list, and is back at three.' },
    ],
    told: [
      { who: 'edda', text: 'I’ll pass that on. They like hearing it early.' },
      {
        who: 'yusra',
        text: 'Good, that goes in Friday’s note to the dealers.',
      },
    ],
  },
  'tea-break': {
    topics: [
      {
        hears: ['biscuit*', 'cookie*', 'cake*', 'tin', 'ginger', 'snack*'],
        says: [
          {
            who: 'joss',
            text: 'The tin was empty when I got here, and I get here first.',
          },
          {
            who: 'perrin',
            text: 'I bought more on the way in. They’re behind the oats, and now everyone knows.',
            react: { who: 'joss', emoji: '🍪' },
          },
        ],
      },
      {
        hears: ['tea', 'coffee', 'kettle*', 'mug*', 'milk'],
        says: [
          {
            who: 'mabry',
            text: 'Yes, please. The mug with paint on it is mine. It’s dry paint.',
            react: { who: 'greer', emoji: '☕' },
          },
        ],
      },
      {
        hears: ['weekend*', 'ride*', 'walk*', 'weather', 'rain*', 'sun*'],
        says: [
          {
            who: 'ludo',
            text: 'I’m taking the test bike along the shore on Saturday. Slowly, before anyone asks.',
            react: { who: 'yusra', emoji: '🌊' },
          },
        ],
      },
      {
        hears: ['music', 'song*', 'radio', 'film*', 'book*', 'game*'],
        says: [
          {
            who: 'greer',
            text: 'The radio in here has been stuck on one station since spring. I’ve grown to like it.',
          },
        ],
      },
      {
        hears: ['dog*', 'cat*', 'bird*'],
        says: [
          {
            who: 'yusra',
            text: 'There’s a gull on the roof here who knows my lunch hour. Does that count?',
            react: { who: 'perrin', emoji: '😄' },
          },
        ],
      },
    ],
    asked: [
      {
        who: 'joss',
        text: 'I have an opinion on that, and it’s a long one. Over a biscuit, later.',
      },
      { who: 'ludo', text: 'Ask me again when I’ve had lunch.' },
    ],
    told: [
      {
        who: 'mabry',
        text: 'This is the best thing anyone has said in here today.',
        react: { who: 'joss', emoji: '😄' },
      },
      { who: 'perrin', text: 'Ha. I’m reading that one out in the kitchen.' },
    ],
  },
};

export const marrowby: TeamScript = {
  id: 'marrowby',
  name: 'Marrowby Cycles',
  start: START,
  places: [
    { id: 'corrow', name: 'Corrow', timeZone: 'America/New_York' },
    {
      id: 'saltern-bay',
      name: 'Saltern Bay',
      timeZone: 'America/Los_Angeles',
    },
  ],
  people: [
    {
      id: 'casey',
      name: 'Casey Miller',
      first: 'Casey',
      role: 'Design and launches',
      place: 'corrow',
      room: 'studio',
      state: 'here',
      now: 'In the studio',
    },
    {
      id: 'greer',
      name: 'Greer Renwick',
      first: 'Greer',
      role: 'Frames',
      place: 'corrow',
      room: 'workbench',
      state: 'here',
      now: 'At the workbench',
    },
    {
      id: 'edda',
      name: 'Edda Marchbank',
      first: 'Edda',
      role: 'Dealers',
      place: 'corrow',
      room: 'train',
      state: 'away',
      now: 'On a train until 3:00 PM',
    },
    {
      id: 'mabry',
      name: 'Mabry Lowell',
      first: 'Mabry',
      role: 'Paint',
      place: 'corrow',
      state: 'here',
      now: 'In the paint room',
    },
    {
      id: 'perrin',
      name: 'Perrin Tollefsen',
      first: 'Perrin',
      role: 'Orders',
      place: 'saltern-bay',
      room: 'kitchen',
      state: 'here',
      now: 'On the order book',
    },
    {
      id: 'yusra',
      name: 'Yusra Kestner',
      first: 'Yusra',
      role: 'Operations',
      place: 'saltern-bay',
      room: 'meeting',
      state: 'here',
      now: 'In the meeting room',
    },
    {
      id: 'ludo',
      name: 'Ludo Pellham',
      first: 'Ludo',
      role: 'Electrics',
      place: 'saltern-bay',
      room: 'shed',
      state: 'here',
      now: 'In the shed with the test bike',
    },
    {
      id: 'joss',
      name: 'Joss Birdwell',
      first: 'Joss',
      role: 'Parts and vans',
      place: 'saltern-bay',
      state: 'quiet',
      now: 'Loading vans, slow to reply',
      slow: 2,
    },
    {
      id: 'rowan',
      name: 'Rowan Wickham',
      first: 'Rowan',
      role: 'Guest, dealer',
      state: 'here',
      now: 'Guest',
      isGuest: true,
    },
  ],
  channels: [
    {
      id: 'haywain',
      name: 'Haywain launch',
      icon: 'bicycle',
      about: '8 people in 2 workshops. Launch day is Friday, January 22.',
      members: [
        'casey',
        'greer',
        'edda',
        'mabry',
        'perrin',
        'yusra',
        'ludo',
        'joss',
      ],
    },
    {
      id: 'front-desk',
      name: 'Front desk',
      icon: 'bell-concierge',
      about: '4 people. Visitors, parcels and keys.',
      members: ['casey', 'greer', 'yusra', 'joss'],
    },
    {
      id: 'frames',
      name: 'Frames',
      icon: 'ruler-combined',
      about: '4 people. Jigs, joints and the load tests.',
      members: ['casey', 'greer', 'ludo', 'joss'],
    },
    {
      id: 'paint',
      name: 'Paint and labels',
      icon: 'paint-roller',
      about: '5 people. Samples, coats and what goes on top.',
      members: ['casey', 'mabry', 'greer', 'perrin', 'joss'],
    },
    {
      id: 'wheels',
      name: 'Wheels and brakes',
      icon: 'dharmachakra',
      about: '4 people. Anything that turns, or stops it turning.',
      members: ['casey', 'joss', 'greer', 'ludo'],
    },
    {
      id: 'orders',
      name: 'Orders',
      icon: 'clipboard-list',
      about: '6 people. New orders land here.',
      members: ['casey', 'perrin', 'greer', 'mabry', 'joss', 'yusra'],
    },
    {
      id: 'dealers',
      name: 'Dealers',
      icon: 'store',
      about: '4 people. What the shops ask for.',
      members: ['casey', 'edda', 'yusra', 'perrin'],
    },
    {
      id: 'tea-break',
      name: 'Tea break',
      icon: 'mug-hot',
      about: '8 people. Anything but work.',
      members: [
        'casey',
        'greer',
        'edda',
        'mabry',
        'perrin',
        'yusra',
        'ludo',
        'joss',
      ],
    },
  ],
  earlier,
  beats: [
    {
      kind: 'post',
      at: 19,
      typing: 7,
      id: 'proof-on-bench',
      channel: 'haywain',
      who: 'greer',
      text: 'The printed proof stays on my bench until two, if anyone in Corrow wants to hold it.',
    },
    {
      kind: 'react',
      at: 24,
      message: 'proof-on-bench',
      who: 'mabry',
      emoji: '👀',
    },
    {
      kind: 'post',
      at: 34,
      typing: 5,
      id: 'second-coat',
      channel: 'paint',
      who: 'mabry',
      text: 'Second coat is on the teal panel. It wants an hour.',
    },
    {
      kind: 'post',
      at: 46,
      typing: 5,
      id: 'racks-left',
      channel: 'orders',
      who: 'joss',
      text: 'Nine long racks on the shelf. I’ll count the short ones when the van’s loaded.',
    },
    { kind: 'react', at: 51, message: 'racks-left', who: 'yusra', emoji: '👍' },
    {
      kind: 'post',
      at: 62,
      typing: 5,
      id: 'good-coffee',
      channel: 'tea-break',
      who: 'joss',
      text: 'Someone has opened the good coffee. I’m not asking who.',
    },
    {
      kind: 'post',
      at: 74,
      typing: 4,
      id: 'good-coffee-answer',
      channel: 'tea-break',
      who: 'mabry',
      text: 'Is it nice, at least?',
    },
    {
      kind: 'react',
      at: 79,
      message: 'good-coffee-answer',
      who: 'joss',
      emoji: '☕',
    },
    {
      kind: 'presence',
      at: 90,
      who: 'joss',
      state: 'here',
      now: 'Van’s loaded, at the parts bench',
    },
    {
      kind: 'post',
      at: 96,
      typing: 6,
      id: 'van-two',
      channel: 'front-desk',
      who: 'joss',
      text: 'Van two has left Saltern Bay with the Corrow parts on it.',
    },
    { kind: 'react', at: 101, message: 'van-two', who: 'greer', emoji: '🚚' },
    {
      kind: 'presence',
      at: 121,
      who: 'mabry',
      state: 'quiet',
      now: 'Spraying, back at 1:45 PM',
    },
    {
      kind: 'post',
      afterCall: true,
      at: 178,
      typing: 5,
      id: 'printer-yes',
      channel: 'haywain',
      who: 'perrin',
      text: 'The printer has our yes. Labels are on the van Thursday.',
    },
    {
      kind: 'react',
      afterCall: true,
      at: 182,
      message: 'printer-yes',
      who: 'yusra',
      emoji: '🎉',
    },
    {
      kind: 'react',
      afterCall: true,
      at: 184,
      message: 'printer-yes',
      who: 'edda',
      emoji: '🎉',
    },
    {
      kind: 'post',
      afterCall: true,
      at: 196,
      typing: 7,
      id: 'battery-wording',
      channel: 'haywain',
      who: 'ludo',
      text: 'Battery wording, as promised: “48 V, 15 Ah. Charge between 32 and 104 °F.” It goes by the socket.',
    },
    {
      kind: 'react',
      afterCall: true,
      at: 201,
      message: 'battery-wording',
      who: 'greer',
      emoji: '👍',
    },
    {
      kind: 'post',
      afterCall: true,
      at: 208,
      typing: 5,
      id: 'ten-roll-or-flat',
      channel: 'haywain',
      who: 'perrin',
      quotes: 'said-27',
      text: 'They asked if the ten come off the roll or flat.',
    },
    {
      kind: 'post',
      afterCall: true,
      at: 217,
      typing: 5,
      id: 'ten-flat',
      channel: 'haywain',
      who: 'greer',
      quotes: 'said-27',
      text: 'Flat, if they can. They curl in the shed.',
    },
    {
      kind: 'post',
      afterCall: true,
      at: 228,
      typing: 4,
      id: 'ten-told',
      channel: 'haywain',
      who: 'perrin',
      quotes: 'said-27',
      text: 'Flat it is. I’ve told them.',
    },
    {
      kind: 'post',
      at: 222,
      typing: 6,
      id: 'show-bikes',
      channel: 'dealers',
      who: 'edda',
      text: 'Two shops asked if the show bikes can be ridden. I said yes, in the parking lot.',
    },
    {
      kind: 'post',
      at: 258,
      typing: 5,
      id: 'bakery-order',
      channel: 'orders',
      who: 'perrin',
      text: 'One more Haywain, for a bakery. Short rack this time.',
    },
    {
      kind: 'react',
      at: 263,
      message: 'bakery-order',
      who: 'joss',
      emoji: '🥖',
    },
    {
      kind: 'post',
      at: 280,
      typing: 5,
      id: 'brake-pads',
      channel: 'wheels',
      who: 'joss',
      text: 'Brake pads are in. Forty pairs, and all the right ones this time.',
    },
    {
      kind: 'post',
      at: 310,
      typing: 5,
      id: 'jig-tomorrow',
      channel: 'frames',
      who: 'ludo',
      text: 'Can I have ten minutes with the long jig tomorrow, before the paint?',
    },
    {
      kind: 'post',
      at: 320,
      typing: 3,
      id: 'jig-tomorrow-answer',
      channel: 'frames',
      who: 'greer',
      text: 'Before nine and it’s yours.',
    },
    {
      kind: 'react',
      at: 324,
      message: 'jig-tomorrow-answer',
      who: 'ludo',
      emoji: '👍',
    },
  ],
  replies,
  call,
  calls: [between],
  doors,
};
