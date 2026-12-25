// Oakfurrow's notes: how the invented companies and funds work, and what the
// words on their pages mean. None rates a share or says what to do with one.
import { daysBack } from './days';

export const KINDS = ['Companies', 'Funds', 'The basics'] as const;

export interface NoteChart {
  title: string;
  note: string;
  /** The chart's name for a screen reader. */
  label: string;
  type: 'bar' | 'line';
  /** What each row is called: a year, a month, an hour. */
  dataKey: string;
  data: Record<string, string | number>[];
  series: { name: string; label: string; color: string }[];
  /** After each figure: "B", "%". */
  unit: string;
}

export interface NotePart {
  heading: string;
  text: string[];
}

export interface Note {
  slug: string;
  kind: (typeof KINDS)[number];
  icon: string;
  title: string;
  dek: string;
  when: string;
  minutes: number;
  /** The company or fund it's about. */
  symbol?: string;
  lead: string;
  chart?: NoteChart;
  parts: NotePart[];
}

/** The last five whole years, so a chart never has one that isn't over. */
const year = (back: number) => String(new Date().getFullYear() - back);

/** The notes, dated when a page asks for them. */
export const notes = (): Note[] => [
  {
    slug: 'how-harrowgate-sells-an-arm',
    kind: 'Companies',
    icon: 'robot',
    title: 'How Harrowgate sells an arm',
    dek: 'A robot that sorts parcels is sold once. The care that keeps it sorting is sold every year.',
    when: daysBack(2),
    minutes: 3,
    symbol: 'HRWG',
    lead: 'Harrowgate Robotics makes arms and carts for warehouses. An arm costs about as much as a small house, so a warehouse buys a few and keeps them for ten years.',
    chart: {
      title: 'Where the money comes from',
      note: 'Billions of demo dollars a year, all invented',
      label: "Harrowgate's sales of arms, and of care and parts, by year",
      type: 'bar',
      dataKey: 'year',
      data: [
        { year: year(5), arms: 2.1, care: 0.4 },
        { year: year(4), arms: 2.4, care: 0.7 },
        { year: year(3), arms: 2.5, care: 1.1 },
        { year: year(2), arms: 2.9, care: 1.6 },
        { year: year(1), arms: 3, care: 2.2 },
      ],
      series: [
        { name: 'arms', label: 'Arms sold', color: 'primary' },
        { name: 'care', label: 'Care and parts', color: 'info' },
      ],
      unit: 'B',
    },
    parts: [
      {
        heading: 'Sold once, looked after always',
        text: [
          'An arm needs belts, grippers and a visit twice a year. Each arm sold brings a little of that every year after.',
          'So the two parts of the business grow in different ways. Sales of arms go up when warehouses are being built. Care goes up as long as the arms already out there keep running.',
        ],
      },
      {
        heading: 'What a quiet year looks like',
        text: [
          "If nobody bought an arm for a year, the first part would go to nothing and the second would hardly move. That's what the word recurring means in a report like this one.",
        ],
      },
    ],
  },
  {
    slug: 'what-larchway-carries',
    kind: 'Companies',
    icon: 'train',
    title: 'What Larchway carries, month by month',
    dek: 'Grain in the fall, timber in the spring, and passengers whenever the roads ice over.',
    when: daysBack(9),
    minutes: 3,
    symbol: 'LRWY',
    lead: 'Larchway Rail runs one long line between small towns. What fills its trains depends on the month.',
    chart: {
      title: 'A year on the line',
      note: 'Thousands of invented carloads a month',
      label: 'Carloads of grain and timber by month',
      type: 'line',
      dataKey: 'month',
      data: [
        ['Jan', 12, 9],
        ['Feb', 11, 12],
        ['Mar', 10, 18],
        ['Apr', 9, 24],
        ['May', 9, 25],
        ['Jun', 10, 21],
        ['Jul', 14, 17],
        ['Aug', 22, 15],
        ['Sep', 34, 13],
        ['Oct', 38, 12],
        ['Nov', 27, 10],
        ['Dec', 16, 9],
      ].map(([month, grain, timber]) => ({ month, grain, timber })),
      series: [
        { name: 'grain', label: 'Grain', color: 'warning' },
        { name: 'timber', label: 'Timber', color: 'primary' },
      ],
      unit: 'k',
    },
    parts: [
      {
        heading: 'Two harvests, one track',
        text: [
          'Grain peaks after the harvest and timber once the ground thaws. The same locomotives pull both, which is why the line is rarely idle.',
          'A dry summer shows up here in October, long before it would in a yearly figure.',
        ],
      },
      {
        heading: 'Why a month beats a year here',
        text: [
          'Set beside the month before it, October always looks wonderful and January always looks poor. Set beside the same month a year ago, it says something about the railway.',
        ],
      },
    ],
  },
  {
    slug: 'a-battery-is-a-warehouse-for-noon',
    kind: 'Companies',
    icon: 'solar-panel',
    title: 'A battery is a warehouse for noon',
    dek: "Sunmill makes most of its power when few people want it. Here's what it does with the rest.",
    when: daysBack(16),
    minutes: 2,
    symbol: 'SNML',
    lead: 'A solar farm is busiest at noon. The towns it serves are busiest at seven in the evening.',
    chart: {
      title: 'One clear day',
      note: 'Invented megawatts, by hour',
      label:
        "Power made and power used through a clear day at one of Sunmill's farms",
      type: 'line',
      dataKey: 'hour',
      data: [
        ['6 AM', 5, 32],
        ['8 AM', 38, 46],
        ['10 AM', 82, 44],
        ['Noon', 104, 42],
        ['2 PM', 96, 43],
        ['4 PM', 61, 52],
        ['6 PM', 18, 74],
        ['8 PM', 0, 81],
        ['10 PM', 0, 55],
      ].map(([hour, made, used]) => ({ hour, made, used })),
      series: [
        { name: 'made', label: 'Made', color: 'warning' },
        { name: 'used', label: 'Used', color: 'info' },
      ],
      unit: ' MW',
    },
    parts: [
      {
        heading: 'Buying low from yourself',
        text: [
          "Power nobody wants at noon goes into the batteries, and comes out in the evening. The farm hasn't made any more of it. It has moved some to an hour when it's wanted.",
          'That makes a battery less like a well and more like a warehouse, with rent, doors and a limit on what fits.',
        ],
      },
      {
        heading: 'What gets lost',
        text: [
          'About a tenth of what goes in never comes out. In this demo, as on a real farm, that is the price of waiting.',
        ],
      },
    ],
  },
  {
    slug: 'where-a-fund-hides-its-cost',
    kind: 'Funds',
    icon: 'coins',
    title: 'Where a fund hides its cost',
    dek: 'No bill ever comes. The cost is taken a sliver at a time, from inside.',
    when: daysBack(12),
    minutes: 2,
    symbol: 'BMDX',
    lead: 'Every fund here has a cost a year, written as a percent. It never shows up as a payment, which makes it easy to miss.',
    parts: [
      {
        heading: 'A sliver each day',
        text: [
          "A fund that costs 0.12% a year takes about a two thousandth of a percent of what it holds each day the market is open. Its price already has that taken out, so there's nothing to see.",
          'On $1,000 held for a year, it comes to $1.20.',
        ],
      },
      {
        heading: 'What it pays for',
        text: [
          'Someone decides what goes in, buys it, and keeps the records. A fund that follows a list costs less than one where people pick, since following is less work.',
          'The funds page has a slider that turns each cost into dollars.',
        ],
      },
    ],
  },
  {
    slug: 'a-price-chart-read-slowly',
    kind: 'The basics',
    icon: 'chart-line',
    title: 'A price chart, read slowly',
    dek: 'Start with the side, then the bottom, and only then look at the line.',
    when: daysBack(20),
    minutes: 2,
    lead: 'A line that shoots up looks like a lot. How much it is depends on the numbers beside it, so read those first.',
    parts: [
      {
        heading: 'The side',
        text: [
          "Look at the lowest figure and the highest. On a chart that runs from $180 to $186, the whole climb is about three percent. The charts here don't start at zero either, since a day's moves would be too small to see.",
        ],
      },
      {
        heading: 'The bottom',
        text: [
          'Then see how long it covers. The same stock can be down for the day, up for the month and flat for the year, all at once. None of those is the real one.',
        ],
      },
      {
        heading: 'The line',
        text: [
          "Now it says what happened, and that's all it says. A line has no way of knowing where it goes next, and on this site neither does anyone else: a timer draws it.",
        ],
      },
    ],
  },
  {
    slug: 'price-to-earnings-without-the-jargon',
    kind: 'The basics',
    icon: 'scale-balanced',
    title: 'Price to earnings, without the jargon',
    dek: 'How many years of profit a price is worth, if the profit never changed.',
    when: daysBack(28),
    minutes: 2,
    lead: "It's one number over another: the price of a share, over what the company earned in a year for each share.",
    parts: [
      {
        heading: 'With a lemonade stand',
        text: [
          'Say a stand earns $10 a year and you could buy it for $150. Its price is fifteen times its earnings, so it would take fifteen years to earn back what it cost, if nothing changed.',
        ],
      },
      {
        heading: 'What it leaves out',
        text: [
          'Something always changes. A high figure can mean that people expect more profit later, or that this year was a bad one. A company that lost money has no figure at all, which is why Teasel Biotech has none here.',
          'It compares things of the same sort best: one railway with another, not a railway with a software company.',
        ],
      },
    ],
  },
];

export const noteOf = (slug: string | undefined) =>
  notes().find(note => note.slug === slug);
