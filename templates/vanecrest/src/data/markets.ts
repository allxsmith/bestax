// Vanecrest's markets. Every town, team, festival, film and game here is
// invented, and so is every source that settles one. Keep it that way: no
// market about a real place, a real person or anything that could happen.
import type { Outcome, Priced } from './engine.ts';
import { longDate, shortDate } from './dates.ts';

export type TopicId =
  'sports' | 'weather' | 'civic' | 'science' | 'culture' | 'business' | 'games';

type Tone = 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

export const TOPICS: Record<
  TopicId,
  { label: string; icon: string; color: Tone }
> = {
  sports: { label: 'Sports', icon: 'trophy', color: 'warning' },
  weather: { label: 'Weather', icon: 'cloud-sun', color: 'info' },
  civic: { label: 'Civic', icon: 'landmark', color: 'link' },
  science: { label: 'Science', icon: 'flask', color: 'primary' },
  culture: { label: 'Culture', icon: 'masks-theater', color: 'danger' },
  business: { label: 'Business', icon: 'store', color: 'success' },
  games: { label: 'Games', icon: 'gamepad', color: 'link' },
};

export const TOPIC_IDS = Object.keys(TOPICS) as TopicId[];

export interface Comment {
  /** A trader's place in PEOPLE. */
  who: number;
  text: string;
  minutes: number;
}

export interface Market extends Priced {
  /** The end of its address. */
  id: string;
  title: string;
  topic: TopicId;
  place: string;
  icon: string;
  /** Days until trading closes. Below 0 once it has. */
  closes: number;
  /** Dollars traded so far, for each outcome. */
  volumes: number[];
  traders: number;
  /** What it is about is happening now. */
  live?: boolean;
  /** What makes it Yes, and what makes it No. */
  rules: string;
  source: string;
  /** For a market that is over, what the source said. */
  found?: string;
  comments: Comment[];
}

/** A question with a yes or a no, as one outcome at its opening chance. */
const question = (seed: number, chance: number, volatility = 0.02) =>
  [
    {
      id: 'yes',
      name: 'Yes',
      short: 'Y',
      odds: {
        symbol: `Q${seed}`,
        name: 'Yes',
        seed,
        price: chance / (100 - chance),
        decimals: 6,
        volatility,
      },
    },
  ] satisfies Outcome[];

/** One of several answers, whose chances come to 100 between them. */
const answer = (
  id: string,
  name: string,
  short: string,
  seed: number,
  chance: number
): Outcome => ({
  id,
  name,
  short,
  odds: {
    symbol: `A${seed}`,
    name,
    seed,
    price: chance,
    decimals: 6,
    // Calmer than one question, so four lines on a chart can be told apart.
    volatility: 0.007,
  },
});

export const MARKETS: Market[] = [
  {
    id: 'fenwhistle-cup',
    title: 'Who wins the Fenwhistle Cup?',
    topic: 'sports',
    place: 'Fenwhistle Cup',
    icon: 'trophy',
    outcomes: [
      answer('gulls', 'Brindlemoor Gulls', 'BG', 1173, 41),
      answer('mariners', 'Saltreach Mariners', 'SM', 1037, 33),
      answer('comets', 'Kestrel Quay Comets', 'KC', 1696, 18),
      answer('otters', 'Quillby Otters', 'QO', 1543, 8),
    ],
    opened: 46,
    closes: 4,
    volumes: [58_100, 39_700, 19_200, 9_400],
    traders: 3812,
    rules: `Resolves to the team that lifts the Fenwhistle Cup at the final on ${longDate(4)}, as the league's match report records it. Each team is its own Yes or No question. If the final is called off and not played within three weeks, every team resolves No.`,
    source: "The Fenwhistle League's official match report",
    comments: [
      {
        who: 5,
        text: 'The Gulls have not lost at home since the leaves came down. Forty-one is generous to everyone else.',
        minutes: 14,
      },
      {
        who: 2,
        text: 'Otters at eight is worth a dollar of play money for the noise their fans would make.',
        minutes: 52,
      },
      {
        who: 8,
        text: 'Mariners rested their keeper last week. That is a side planning for a final.',
        minutes: 190,
      },
    ],
  },
  {
    id: 'port-wrenna-snow',
    title: `Will Port Wrenna see snow by ${shortDate(16)}?`,
    topic: 'weather',
    place: 'Port Wrenna',
    icon: 'snowflake',
    outcomes: question(286, 62),
    opened: 38,
    closes: 16,
    volumes: [48_200],
    traders: 1204,
    rules: `Resolves Yes if the Port Wrenna Harbor weather station logs at least half an inch of fresh snow on any day up to and including ${longDate(16)}. Anything less, or no log, resolves No.`,
    source: 'Port Wrenna Harbor weather station, daily log',
    comments: [
      {
        who: 4,
        text: 'The harbor log rounds down. A quarter of an inch on the quay has settled No before.',
        minutes: 9,
      },
      {
        who: 0,
        text: 'Wind goes round to the north on Thursday. I bought at 55 and I am not selling yet.',
        minutes: 37,
      },
      {
        who: 7,
        text: 'My aunt says her knee hurts, which is the only forecast this town has ever trusted.',
        minutes: 120,
      },
      {
        who: 3,
        text: 'Read the rules before you buy: any one day counts, not just the last one.',
        minutes: 305,
      },
    ],
  },
  {
    id: 'brindlemoor-footbridge',
    title: `Will Brindlemoor's new footbridge open by ${shortDate(75)}?`,
    topic: 'civic',
    place: 'Brindlemoor',
    icon: 'bridge',
    outcomes: question(742, 27),
    opened: 52,
    closes: 75,
    volumes: [12_900],
    traders: 418,
    rules: `Resolves Yes if the Brindlemoor town works office records the footbridge as open to walkers on or before ${longDate(75)}. A ribbon cut with the gates still shut resolves No.`,
    source: 'Brindlemoor town works office, public notices',
    comments: [
      {
        who: 6,
        text: 'They have moved the date twice and there is still no handrail on the east side.',
        minutes: 64,
      },
    ],
  },
  {
    id: 'lanternfall-best-picture',
    title: 'Which film wins Best Picture at Lanternfall?',
    topic: 'culture',
    place: 'Lanternfall Festival',
    icon: 'film',
    outcomes: [
      answer('salt-orchard', 'The Salt Orchard', 'SO', 1031, 38),
      answer('quiet-bells', 'Nine Quiet Bells', 'NB', 1146, 27),
      answer('kiln-moon', 'Under the Kiln Moon', 'KM', 1538, 21),
      answer('paper-comets', 'Paper Comets', 'PC', 1259, 14),
    ],
    opened: 24,
    closes: 33,
    volumes: [12_000, 8_600, 6_700, 4_300],
    traders: 962,
    rules: `Resolves to the film named Best Picture at the Lanternfall Festival's closing night on ${longDate(33)}. A tie resolves every film that shares it Yes.`,
    source: "The Lanternfall Festival's published list of winners",
    comments: [
      {
        who: 9,
        text: 'Nine Quiet Bells made the whole back row cry at the preview, projectionist included.',
        minutes: 41,
      },
      {
        who: 1,
        text: 'The jury has picked the longest film three years running. Check the running times.',
        minutes: 260,
      },
    ],
  },
  {
    id: 'hollin-3-balloon',
    title: 'Will the Hollin-3 weather balloon climb past 20 miles?',
    topic: 'science',
    place: 'Hollin-3',
    icon: 'satellite',
    outcomes: question(194, 74),
    opened: 19,
    closes: 12,
    volumes: [9_400],
    traders: 301,
    rules: `Resolves Yes if the Hollin-3 balloon's own altimeter reads more than 20 miles at any point in its flight, launched on or before ${longDate(12)}. A scrubbed launch resolves No.`,
    source: 'Hollin field station, flight record',
    comments: [
      {
        who: 2,
        text: 'Hollin-2 passed 15 with gas to spare, and this one is a size up.',
        minutes: 88,
      },
    ],
  },
  {
    id: 'brindlemoor-library-levy',
    title: "Will Brindlemoor's library levy pass?",
    topic: 'civic',
    place: 'Brindlemoor',
    icon: 'book-open',
    outcomes: question(825, 68),
    opened: 40,
    closes: 56,
    volumes: [22_500],
    traders: 734,
    rules: `Resolves Yes if the Brindlemoor town clerk certifies more votes for the library levy than against it at the town meeting on ${longDate(56)}. A tie resolves No.`,
    source: "The Brindlemoor town clerk's certified count",
    comments: [
      {
        who: 0,
        text: 'Every vote in this town turns on the parking. The levy has parking in it.',
        minutes: 150,
      },
      {
        who: 8,
        text: 'The reading room was full on a Tuesday. That is your poll.',
        minutes: 410,
      },
    ],
  },
  {
    id: 'cindergrotto-speedrun',
    title: `Will anyone finish Cindergrotto in under 20 minutes by ${shortDate(15)}?`,
    topic: 'games',
    place: 'Cindergrotto',
    icon: 'gamepad',
    outcomes: question(704, 35, 0.035),
    opened: 33,
    closes: 15,
    volumes: [15_300],
    traders: 655,
    rules: `Resolves Yes if the Cindergrotto Runners board verifies a full run under 20 minutes that was finished on or before ${longDate(15)}. A run still waiting to be verified three days after that resolves No.`,
    source: 'The Cindergrotto Runners board',
    comments: [
      {
        who: 7,
        text: 'Someone found a way to skip the bellows room this morning. That is forty seconds.',
        minutes: 22,
      },
      {
        who: 3,
        text: 'Forty seconds nobody can hit twice. I am staying on No.',
        minutes: 31,
      },
    ],
  },
  {
    id: 'port-wrenna-night-ferry',
    title: `Will the Port Wrenna ferry add a night crossing by ${shortDate(196)}?`,
    topic: 'business',
    place: 'Port Wrenna',
    icon: 'ferry',
    outcomes: question(566, 44, 0.03),
    opened: 9,
    closes: 196,
    volumes: [6_100],
    traders: 207,
    rules: `Resolves Yes if the Port Wrenna Ferry Company's timetable lists a crossing that leaves after 10 PM on or before ${longDate(196)}. One-off sailings don't count.`,
    source: "The Port Wrenna Ferry Company's timetable",
    comments: [],
  },
  {
    id: 'mariners-three-goals',
    title: 'Will the Mariners score 3 or more against the Gulls tonight?',
    topic: 'sports',
    place: 'Fenwhistle League',
    icon: 'futbol',
    outcomes: question(549, 22, 0.05),
    opened: 6,
    closes: 0.125,
    volumes: [18_800],
    traders: 1077,
    live: true,
    rules:
      "Resolves Yes if the match report credits the Saltreach Mariners with three or more goals in tonight's match against the Brindlemoor Gulls. An abandoned match resolves No.",
    source: "The Fenwhistle League's official match report",
    comments: [
      {
        who: 1,
        text: 'One up at the half and pressing. This is cheap.',
        minutes: 3,
      },
      {
        who: 5,
        text: 'Nobody has put three past the Gulls all season.',
        minutes: 6,
      },
    ],
  },
  {
    id: 'saltreach-harbor-ice',
    title: `Will Saltreach Bay's harbor freeze over by ${shortDate(94)}?`,
    topic: 'weather',
    place: 'Saltreach Bay',
    icon: 'icicles',
    outcomes: question(646, 9),
    opened: 28,
    closes: 94,
    volumes: [4_800],
    traders: 156,
    rules: `Resolves Yes if the Saltreach Bay harbor office closes the harbor to small boats for ice on or before ${longDate(94)}. Ice along the quay with boats still moving resolves No.`,
    source: 'Saltreach Bay harbor office, notices to boats',
    comments: [],
  },
  {
    id: 'oddlow-comet',
    title: `Will Oddlow Observatory spot comet K-17 by ${shortDate(47)}?`,
    topic: 'science',
    place: 'Oddlow Observatory',
    icon: 'meteor',
    outcomes: question(693, 51),
    opened: 31,
    closes: 47,
    volumes: [7_700],
    traders: 244,
    rules: `Resolves Yes if Oddlow Observatory's log records a confirmed sighting of comet K-17 on or before ${longDate(47)}. A possible sighting that isn't confirmed resolves No.`,
    source: "Oddlow Observatory's night log",
    comments: [
      {
        who: 4,
        text: 'Cloud all week over Oddlow. The comet can be as bright as it likes.',
        minutes: 75,
      },
    ],
  },
  {
    id: 'lanternfall-sellout',
    title: 'Will the Lanternfall Festival sell out all three nights?',
    topic: 'culture',
    place: 'Lanternfall Festival',
    icon: 'ticket',
    outcomes: question(180, 81),
    opened: 26,
    closes: 30,
    volumes: [11_200],
    traders: 389,
    rules: `Resolves Yes if the Lanternfall Festival's box office posts all three nights as sold out before the doors open on ${longDate(30)}. Returned tickets put back on sale don't change it.`,
    source: "The Lanternfall Festival's box office",
    comments: [
      {
        who: 9,
        text: 'Two nights gone already, and the third is the one with the lanterns.',
        minutes: 210,
      },
    ],
  },
  {
    id: 'harvest-regatta',
    title: 'Did the Port Wrenna Harvest Regatta start on time?',
    topic: 'sports',
    place: 'Port Wrenna',
    icon: 'sailboat',
    outcomes: question(267, 78),
    opened: 32,
    closes: -6,
    result: { yes: 'yes', day: 6 },
    volumes: [21_700],
    traders: 842,
    rules: `Resolved Yes if the Harvest Regatta's starting horn sounded by 9:05 AM on ${longDate(-6)}, by the harbor office's race log. A later start, or no race that day, resolved No.`,
    source: 'Port Wrenna harbor office, race log',
    found: `The harbor office logged the starting horn at 9:00 AM on ${longDate(-6)}, on time.`,
    comments: [
      {
        who: 6,
        text: 'First time in four years. The horn was early if anything.',
        minutes: 8600,
      },
    ],
  },
  {
    id: 'hollin-2-balloon',
    title: 'Did the Hollin-2 balloon pass 15 miles?',
    topic: 'science',
    place: 'Hollin-2',
    icon: 'satellite-dish',
    outcomes: question(450, 71),
    opened: 25,
    closes: -2,
    result: { yes: 'yes', day: 2 },
    volumes: [8_300],
    traders: 276,
    rules: `Resolved Yes if the Hollin-2 balloon's own altimeter read more than 15 miles at any point in its flight on ${longDate(-2)}. A scrubbed launch resolved No.`,
    source: 'Hollin field station, flight record',
    found: 'The flight record shows the balloon at 16.4 miles when it burst.',
    comments: [],
  },
  {
    id: 'brindlemoor-harbor-tree',
    title: `Did Brindlemoor light its harbor tree by ${shortDate(-11)}?`,
    topic: 'civic',
    place: 'Brindlemoor',
    icon: 'tree',
    outcomes: question(685, 58),
    opened: 29,
    closes: -11,
    result: { yes: null, day: 11 },
    volumes: [10_600],
    traders: 361,
    rules: `Resolved Yes if the harbor tree's lights were on by midnight on ${longDate(-11)}, by the town's own notice. Lights that came on later resolved No.`,
    source: 'Brindlemoor town works office, public notices',
    found: 'The town works office lit the tree a day late, after a fuse went.',
    comments: [
      {
        who: 2,
        text: 'One fuse. All that money on one fuse.',
        minutes: 15700,
      },
    ],
  },
];

export const marketOf = (id: string | undefined) =>
  MARKETS.find(market => market.id === id);

/** The markets still trading. */
export const OPEN = MARKETS.filter(({ result }) => !result);
/** The markets that are over, the newest first. */
export const OVER = MARKETS.filter(({ result }) => result).sort(
  (a, b) => (a.result?.day ?? 0) - (b.result?.day ?? 0)
);

export const isGroup = ({ outcomes }: Market) => outcomes.length > 1;

/** What a market has traded, in dollars. */
export const volumeOf = ({ volumes }: Market) =>
  volumes.reduce((sum, volume) => sum + volume, 0);

/** An outcome as a sentence names it: the team or the film, or nothing. */
export const outcomeName = (market: Market, id: string) =>
  isGroup(market)
    ? market.outcomes.find(outcome => outcome.id === id)?.name
    : undefined;
