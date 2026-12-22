/**
 * Everything The Long Fade says: the show, its hosts and its episodes. The
 * show, its people, their songs and their records are invented. Swap this
 * file for your podcast host's API or your feed.
 */

export const SHOW = {
  name: 'The Long Fade',
  line: 'One song, start to finish',
  about:
    'Musicians take apart one song they made, from the first hum to the last fade. Every other Tuesday.',
  feed: 'https://thelongfade.example/feed.xml',
  email: 'hello@thelongfade.example',
  rating: '4.9 from 1,240 ratings',
};

export const NAV = [
  { label: 'Episodes', to: '/episodes', within: '/episodes/*' },
  { label: 'About', to: '/about' },
  { label: 'Support the show', to: '/support' },
  { label: 'Pitch us', to: '/pitch' },
];

export const HOSTS = [
  {
    name: 'Ines Calloway',
    role: 'Producer and bass player',
    bio: 'Ines has mixed records in basements, churches and one lighthouse. She asks about the gear.',
    color: 'primary',
  },
  {
    name: 'Theo Marsh',
    role: 'Songwriter and radio host',
    bio: 'Theo has written songs for other people for fifteen years. He asks about the words.',
    color: 'success',
  },
] as const;

export interface Episode {
  n: number;
  season: number;
  title: string;
  guest: string;
  /** What the guest does, for the box beside the episode. */
  role: string;
  /** A line about the guest and the record the song is on. */
  bio: string;
  song: string;
  /** ISO, for sorting. */
  date: string;
  dateLabel: string;
  minutes: number;
  text: string;
  tags: string[];
  /** How many times it has been heard. */
  listens: number;
}

const episode = (
  n: number,
  season: number,
  date: string,
  dateLabel: string,
  minutes: number,
  listens: number,
  title: string,
  guest: string,
  role: string,
  song: string,
  tags: string[],
  text: string,
  bio: string
): Episode => ({
  n,
  season,
  date,
  dateLabel,
  minutes,
  listens,
  title,
  guest,
  role,
  song,
  tags,
  text,
  bio,
});

export const EPISODES: Episode[] = [
  episode(
    14,
    3,
    '2026-12-15',
    'December 15, 2026',
    52,
    18402,
    'The bridge that took a year',
    'Odessa Vane',
    'Singer and songwriter',
    'Paper Lanterns',
    ['Indie folk', 'Songwriting', 'Strings'],
    'Odessa wrote the verses of “Paper Lanterns” on one train ride. The bridge took her twelve months and a borrowed cello.',
    'Odessa makes quiet records in loud cities. “Paper Lanterns” is the third song on her second album, Glasshouse Weather.'
  ),
  episode(
    13,
    3,
    '2026-12-01',
    'December 1, 2026',
    47,
    21350,
    'A drum machine from a yard sale',
    'Felix Amari',
    'Producer',
    'Two Broken Pads',
    ['Electronic', 'Gear'],
    'How a four-dollar drum machine with two broken pads became the heartbeat of a whole record.',
    'Felix builds songs out of machines other people gave up on. “Two Broken Pads” opens his record Yard Sale.'
  ),
  episode(
    12,
    3,
    '2026-11-17',
    'November 17, 2026',
    58,
    19870,
    'Singing it wrong on purpose',
    'Ruth Achebe-Lowe',
    'Singer',
    'Hairline',
    ['Soul', 'Vocals'],
    'Ruth on the take where her voice cracked, and why every later take sounded worse.',
    'Ruth sang in other people’s bands for a decade. “Hairline” is the first song she put her own name on.'
  ),
  episode(
    11,
    3,
    '2026-11-03',
    'November 3, 2026',
    44,
    16240,
    'Twelve strings, one chord',
    'The Halvorsen Twins',
    'Guitar duo',
    'Key of D',
    ['Folk', 'Guitar'],
    'Two brothers, one guitar between them, and a song that never leaves the key of D.',
    'Nils and Anders Halvorsen have shared one twelve-string since they were nine. “Key of D” closes their record One Guitar.'
  ),
  episode(
    10,
    3,
    '2026-10-20',
    'October 20, 2026',
    51,
    17990,
    'Recording in a stairwell',
    'Mara Quintero',
    'Singer and engineer',
    'Level Three',
    ['Indie folk', 'Recording'],
    'The reverb on Mara’s album is real. It’s the back stairs of a parking garage at 3 a.m.',
    'Mara engineers her own records, mostly at night. “Level Three” is named for the floor she recorded it on.'
  ),
  episode(
    9,
    3,
    '2026-10-06',
    'October 6, 2026',
    49,
    15120,
    'The song my grandmother hummed',
    'Jonah Feld',
    'Pianist',
    'Four Bars',
    ['Piano', 'Songwriting'],
    'Jonah spent a winter trying to finish a melody he only knew the first four bars of.',
    'Jonah plays piano in a room with no clock. “Four Bars” is the title track of his third record.'
  ),
  episode(
    8,
    2,
    '2026-05-19',
    'May 19, 2026',
    46,
    24610,
    'A chorus with no words',
    'Lio Castellan',
    'Singer and songwriter',
    'Oh, Anyway',
    ['Pop', 'Songwriting'],
    'Lio wrote three sets of words for the chorus, threw them all out, and kept the placeholder.',
    'Lio writes pop songs that sound like they were easy. “Oh, Anyway” is the single from Small Talk.'
  ),
  episode(
    7,
    2,
    '2026-05-05',
    'May 5, 2026',
    55,
    22080,
    'The tape that got left in the sun',
    'Wren Okafor',
    'Producer',
    'Dashboard',
    ['Electronic', 'Recording'],
    'A cassette warped on a dashboard, and the wobble became the hook.',
    'Wren records to tape because tape gives up sometimes. “Dashboard” is the first song on Heat Damage.'
  ),
  episode(
    6,
    2,
    '2026-04-21',
    'April 21, 2026',
    42,
    19340,
    'Forty takes of a handclap',
    'Sunny Bell & the Low Tide',
    'Band',
    'Clap Twice',
    ['Soul', 'Rhythm'],
    'Six people, one microphone, and an afternoon spent clapping slightly out of time on purpose.',
    'Sunny Bell & the Low Tide are six friends from the same street. “Clap Twice” is on their record Porch Season.'
  ),
  episode(
    5,
    2,
    '2026-04-07',
    'April 7, 2026',
    50,
    20450,
    'Writing for a voice that isn’t yours',
    'Dara Whitlock',
    'Songwriter',
    'Borrowed Coat',
    ['Pop', 'Songwriting'],
    'Dara wrote “Borrowed Coat” for another singer, got it back, and had to learn to sing it herself.',
    'Dara has written songs for other people for years. “Borrowed Coat” is the first one she kept.'
  ),
  episode(
    4,
    1,
    '2025-11-18',
    'November 18, 2025',
    39,
    28900,
    'The out-of-tune piano',
    'Marguerite Sol',
    'Pianist and singer',
    'Upright',
    ['Piano', 'Recording'],
    'The piano was a quarter-tone flat. Marguerite tuned the whole band down to meet it.',
    'Marguerite plays whatever piano the room has. “Upright” is from her record House Keys.'
  ),
  episode(
    3,
    1,
    '2025-11-04',
    'November 4, 2025',
    45,
    26130,
    'One microphone, five people',
    'The Paper Kites Club',
    'Band',
    'Lean In',
    ['Folk', 'Recording'],
    'How a band mixes itself by standing closer to, or further from, a single microphone.',
    'The Paper Kites Club record live, in one room, in one take. “Lean In” is how they explain it.'
  ),
  episode(
    2,
    1,
    '2025-10-21',
    'October 21, 2025',
    48,
    31240,
    'The demo was better',
    'Caspian Reyes',
    'Singer and guitarist',
    'Voice Memo 41',
    ['Indie folk', 'Songwriting'],
    'Caspian spent a studio budget trying to beat a phone recording, and then released the phone recording.',
    'Caspian writes on a nylon-string guitar with a cracked top. “Voice Memo 41” kept its working title.'
  ),
  episode(
    1,
    1,
    '2025-10-07',
    'October 7, 2025',
    41,
    35870,
    'Where the fade begins',
    'Ines Calloway and Theo Marsh',
    'Your hosts',
    'Test Tone',
    ['Songwriting', 'Gear'],
    'The hosts take apart the show’s own theme song, and argue about when a fade should start.',
    'Ines and Theo wrote the theme, “Test Tone”, in an afternoon, and have argued about its ending ever since.'
  ),
];

export const SEASONS = [3, 2, 1];

export const latest = () => EPISODES[0];

export const episodeOf = (n: number) => EPISODES.find(other => other.n === n);

/** Episodes that share a tag with one, most heard first. */
export const moreLike = (one: Episode, count: number) =>
  EPISODES.filter(
    other => other !== one && other.tags.some(tag => one.tags.includes(tag))
  )
    .sort((a, b) => b.listens - a.listens)
    .slice(0, count);

/**
 * An episode's chapters. The latest has its own. The others follow the
 * show's shape, each part at its share of the episode's length.
 */
const SHAPE: [number, string][] = [
  [0, 'Cold open'],
  [0.07, 'Before the song'],
  [0.24, 'The first demo'],
  [0.45, 'What changed, and why'],
  [0.7, 'The take that worked'],
  [0.9, 'The long fade'],
];

export function chaptersOf(one: Episode) {
  if (one.n === 14)
    return [
      { at: 0, title: 'Cold open: the hum on the train' },
      { at: 192, title: 'Who Odessa was before the record' },
      { at: 700, title: 'Writing the verses in a week' },
      { at: 1085, title: 'The bridge that wouldn’t come' },
      { at: 1770, title: 'A borrowed cello' },
      { at: 2475, title: 'The long fade' },
      { at: 2940, title: 'What’s next' },
    ];
  return SHAPE.map(([share, title]) => ({
    at: Math.round((one.minutes * 60 * share) / 5) * 5,
    title,
  }));
}

export interface Line {
  /** Seconds from the start. */
  at: number;
  who: string;
  words: string;
}

/** A stretch of an episode's transcript, around its turning point. */
export function transcriptOf(one: Episode): Line[] {
  if (one.n === 14)
    return [
      {
        at: 1078,
        who: 'Theo Marsh',
        words:
          'So the verses are done in a week. And then nothing for how long?',
      },
      {
        at: 1085,
        who: 'Odessa Vane',
        words:
          'A year. Eleven months, if I’m being generous to myself. I had the chords, I had a melody that went up when it should have gone down.',
      },
      {
        at: 1101,
        who: 'Odessa Vane',
        words:
          'Every time I sang it, it sounded like a different song had wandered in.',
      },
      {
        at: 1114,
        who: 'Ines Calloway',
        words: 'We have the demo from that spring. Can we play it?',
      },
      { at: 1122, who: 'Odessa Vane', words: 'Please don’t. Okay, play it.' },
      {
        at: 1129,
        who: 'Theo Marsh',
        words: 'That’s not bad! That’s a whole other song, but it’s not bad.',
      },
    ];
  const turn = chaptersOf(one)[3].at;
  const guest = one.guest.includes(' and ') ? 'Ines Calloway' : one.guest;
  const asks = guest === 'Ines Calloway' ? 'Theo Marsh' : 'Ines Calloway';
  return [
    {
      at: turn,
      who: 'Theo Marsh',
      words: `Let’s play the first version of “${one.song}”. Tell us what we’re hearing.`,
    },
    {
      at: turn + 9,
      who: guest,
      words:
        'That’s the one from before I knew what the song was. Listen to how fast it is. I was in a hurry to be done.',
    },
    {
      at: turn + 24,
      who: asks,
      words: 'And what’s that sound under the second verse?',
    },
    {
      at: turn + 31,
      who: guest,
      words: 'A mistake. We kept it. It’s on the record, a little quieter.',
    },
    {
      at: turn + 43,
      who: 'Theo Marsh',
      words: 'So when did it slow down?',
    },
    {
      at: turn + 49,
      who: guest,
      words: 'When I stopped trying to finish it. That’s the version you know.',
    },
  ];
}

/** The recordings an episode plays, in order, each where it starts. */
export function songsOf(one: Episode) {
  const [, , demo, , take, fade] = chaptersOf(one);
  return [
    { at: demo.at, title: `“${one.song}”, the first demo`, kind: 'Demo' },
    { at: take.at, title: `“${one.song}”, the take that worked`, kind: 'Take' },
    { at: fade.at, title: `“${one.song}”, as released`, kind: 'Record' },
  ];
}

/**
 * Listens on each of an episode's first seven days, invented: most on the
 * day it comes out, then a tail, in a shape every episode shares.
 */
const WEEK = [0.34, 0.21, 0.13, 0.1, 0.08, 0.07, 0.07];
const DAYS = ['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon'];

export const firstWeekOf = (one: Episode) =>
  WEEK.map((share, index) => ({
    day: DAYS[index],
    listens: Math.round((one.listens * 0.6 * share) / 10) * 10,
  }));

/** Listens to the whole show each month of 2026, invented. */
export const MONTHLY = [
  { month: 'Jan', listens: 61000 },
  { month: 'Feb', listens: 64000 },
  { month: 'Mar', listens: 70000 },
  { month: 'Apr', listens: 88000 },
  { month: 'May', listens: 97000 },
  { month: 'Jun', listens: 84000 },
  { month: 'Jul', listens: 79000 },
  { month: 'Aug', listens: 81000 },
  { month: 'Sep', listens: 90000 },
  { month: 'Oct', listens: 108000 },
  { month: 'Nov', listens: 116000 },
  { month: 'Dec', listens: 120000 },
];

export const FIGURES = [
  {
    icon: 'microphone-lines',
    value: String(EPISODES.length),
    label: 'episodes',
  },
  { icon: 'layer-group', value: String(SEASONS.length), label: 'seasons' },
  { icon: 'headphones', value: '120k', label: 'listens a month' },
  { icon: 'star', value: '4.9', label: 'average rating' },
];

export const STEPS = [
  {
    icon: 'music',
    title: 'Pick a song',
    text: 'The guest picks one they made, any year, any size.',
  },
  {
    icon: 'folder-open',
    title: 'Gather the files',
    text: 'Memos, demos, stems. Whatever survived.',
  },
  {
    icon: 'comments',
    title: 'Talk it through',
    text: 'Two hours in the studio, playing it in order.',
  },
  {
    icon: 'sliders',
    title: 'Cut and mix',
    text: 'A month of editing, and the fade, last.',
  },
];

export const QUESTIONS = [
  {
    question: 'Can I pitch my own song?',
    answer:
      'Yes. Use the pitch form, and send the files you still have. A rough demo is fine.',
  },
  {
    question: 'Do you play the whole song?',
    answer: 'Always, at the end, with the artist’s blessing.',
  },
  {
    question: 'Is there a transcript?',
    answer: 'Every episode has one, a week after it comes out.',
  },
  {
    question: 'Who pays for the show?',
    answer: 'Our supporters. There are no ads, and there won’t be.',
  },
];

export const PLANS = [
  {
    id: 'listener',
    name: 'Listener',
    icon: 'headphones',
    price: 0,
    unit: 'always',
    blurb: 'Every episode, free, forever.',
    features: ['Every episode', 'Transcripts', 'The email when one comes out'],
    ask: 'Follow the show',
  },
  {
    id: 'supporter',
    name: 'Supporter',
    icon: 'heart',
    price: 5,
    blurb: 'Pay for the studio, get the extras.',
    features: [
      'A bonus episode each month',
      'Your own private feed',
      'Episodes a week early',
      'Your name in the credits',
    ],
    popular: true,
    ask: 'Become a supporter',
  },
  {
    id: 'crew',
    name: 'Studio crew',
    icon: 'sliders',
    price: 12,
    blurb: 'For the people who stay for the stems.',
    features: [
      'Everything in Supporter',
      'The full stems of each song',
      'A live session each season',
      'Vote on the next guest',
    ],
    ask: 'Join the crew',
  },
];
