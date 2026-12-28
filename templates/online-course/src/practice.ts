// The practice sets: sights to work, a step at a time, with the mistakes
// people make at each step and what to say about them. Every answer is worked
// out from where the sight was taken, so the numbers always agree.
import {
  angle,
  clock,
  crossing,
  inWords,
  latitude,
  noonAt,
  parts,
  sideOf,
  sunOn,
  tenth,
  type Noon,
  type Side,
} from './sun';

export interface Climb {
  at: number;
  height: number;
  /** How far under its top the sun is a minute from noon, in minutes of arc. */
  bend: number;
}

/** A wrong answer with a known cause. */
export interface Slip {
  value: number;
  side?: Side;
  title: string;
  text: string;
}

export interface Step {
  ask: string;
  hint: string;
  /** Minutes of arc, or of time for a `time` step. */
  answer: number;
  unit: 'angle' | 'time';
  sides?: [Side, Side];
  side?: Side;
  slips: Slip[];
  /** The working, for a student who asks to be shown. */
  how: string;
}

export interface Sight {
  id: string;
  title: string;
  facts: [label: string, value: string][];
  note?: string;
  /** What's drawn beside the facts. */
  view: 'horizon' | 'arc' | 'clock' | 'stars';
  /** What the arm is set to, for a reading of the arc. */
  setting?: number;
  /** The sun's climb around noon: when, and how high it got. */
  climb?: Climb;
  steps: Step[];
  /** What it comes to, once it's worked. */
  result: string;
  resultText: string;
  /** How far the sight put you from where you were. */
  miles?: number;
}

export interface PracticeSet {
  slug: string;
  title: string;
  /** What each of its problems is called: "Sight 2 of 3". */
  unit: string;
  count: string;
  icon: string;
  part: string;
  line: string;
  sights: Sight[];
}

const day = (year: number, month: number, date: number) =>
  new Date(year, month - 1, date).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
  });

const OPPOSITE = { N: 'S', S: 'N', E: 'W', W: 'E' } as const;
const NAMES = { N: 'north', S: 'south', E: 'east', W: 'west' } as const;

const wrongSide = (value: number, side: Side, text: string): Slip => ({
  value,
  side: OPPOSITE[side],
  title: `The number’s right. The side isn’t.`,
  text,
});

/** The two steps of a noon sight. */
function noonSteps(noon: Noon): Step[] {
  const { height, fromOverhead, place, sun, sameSide, facing } = noon;
  const side = sideOf(place);
  const north = facing === 'North' && side === 'N';
  const south = facing === 'South' && side === 'S';
  // Looking away from your own pole you add or take away. Looking toward it,
  // the sun is farther out than you are, so it comes off the sun's place.
  const toward = north || south;
  const added = tenth(Math.abs(sun) + fromOverhead);
  const apart = tenth(Math.abs(Math.abs(sun) - fromOverhead));
  const away = facing === 'South' ? 'north' : 'south';
  const borrowed = parts(height);
  const why = toward
    ? `You’re looking ${facing.toLowerCase()} at it, so the sun is farther ${NAMES[side]} than you are. Take your distance from overhead away from the sun’s place.`
    : sameSide
      ? 'You and the sun are on the same side of the equator, so its distance goes on.'
      : `The sun is ${NAMES[sideOf(sun)]} of the equator and you’re ${NAMES[side]} of it, so you’re on different sides. Which way does that go?`;
  const slip = toward || !sameSide ? added : apart;
  return [
    {
      ask: 'How far is the sun from overhead?',
      hint: 'Take its height from 90°.',
      answer: fromOverhead,
      unit: 'angle',
      slips: [
        {
          value: height,
          title: 'That’s the sun’s height.',
          text: 'It’s measured up from the horizon. This step wants what’s left between the sun and the point over your head.',
        },
        {
          value: tenth(
            (90 - borrowed.degrees) * 60 + ((60 - borrowed.minutes) % 60)
          ),
          title: 'Not yet. You’re one degree too high.',
          text: 'You borrowed 60 minutes from the degrees, so there are 89° left to take from, not 90°.',
        },
      ],
      how: `90° 00.0′ less ${inWords(height)} is ${inWords(fromOverhead)}.`,
    },
    {
      ask: 'What’s your latitude?',
      hint: `Allow for the sun’s place, ${latitude(sun)}.`,
      answer: Math.abs(place),
      unit: 'angle',
      sides: ['N', 'S'],
      side,
      slips: [
        {
          value: slip,
          title: `Not yet. You ${slip === added ? 'added' : 'took away'} the ${inWords(sun)}.`,
          text: why,
        },
        wrongSide(
          Math.abs(place),
          side,
          `You looked ${facing.toLowerCase()} at the sun, so you’re ${away} of the spot it’s over. Come ${inWords(fromOverhead)} ${away} from ${latitude(sun)} and you’re ${NAMES[side]} of the equator.`
        ),
      ],
      how: toward
        ? `${inWords(sun)} less ${inWords(fromOverhead)} is ${latitude(place)}.`
        : `${inWords(fromOverhead)} ${sameSide ? 'and' : 'less'} ${inWords(sun)} is ${latitude(place)}.`,
    },
  ];
}

/** The sun turns 15 minutes of arc in a minute, along a curve this sharp at its top. */
const bendOf = ({ place, sun, fromOverhead }: Noon) => {
  const inRadians = (minutes: number) => (minutes / 60) * (Math.PI / 180);
  return (
    (0.0327 * Math.cos(inRadians(place)) * Math.cos(inRadians(sun))) /
    Math.sin(inRadians(fromOverhead))
  );
};

const milesWords = (miles: number) =>
  `${miles} ${miles === 1 ? 'mile' : 'miles'}`;

/** A noon sight off a light: its latitude, and how far south of it you came out. */
function noonOff({
  id,
  title,
  light,
  lightAt,
  miles,
  on: [year, month, date],
  noon: at,
  after,
}: {
  id: string;
  title: string;
  light: string;
  lightAt: number;
  /** How far south of the light the sight puts you, or north for less than 0. */
  miles: number;
  on: [number, number, number];
  /** Local noon, in minutes past midnight. */
  noon: number;
  after: string;
}): Sight {
  const noon = noonAt(tenth(lightAt - miles), sunOn(year, month, date).place);
  return {
    id,
    title,
    facts: [
      ['Date', day(year, month, date)],
      ['Sun’s height', inWords(noon.height)],
      ['Facing', noon.facing],
      ['Sun’s place', latitude(noon.sun)],
    ],
    note: 'The height is already corrected.',
    view: 'horizon',
    climb: { at, height: noon.height, bend: bendOf(noon) },
    steps: noonSteps(noon),
    result: `${latitude(noon.place)}. You’re on the chart.`,
    resultText: `${light} is at ${latitude(lightAt)}, so you’re ${milesWords(Math.abs(miles))} ${miles > 0 ? 'south' : 'north'} of it. ${after}`,
    miles: Math.abs(miles),
  };
}

/* ------------------------------------------------------- Read the arc */

const SETTINGS: [number, number][] = [
  [42, 15],
  [36, 40],
  [58, 5],
  [21, 52],
  [67, 28],
  [49, 33],
  [12, 47],
  [74, 9],
];

const readings: Sight[] = SETTINGS.map(([degrees, minutes], i) => {
  const setting = angle(degrees, minutes);
  return {
    id: `${i + 1}`,
    title: 'What does the arm say?',
    facts: [],
    note: 'The mark on the arm points at both.',
    view: 'arc',
    setting,
    steps: [
      {
        ask: 'Read the angle',
        hint: 'The degree the mark has passed, then the minutes on the drum.',
        answer: setting,
        unit: 'angle',
        slips: [
          {
            value: setting + 60,
            title: 'You’re one degree too high.',
            text: 'The mark is nearly at the next degree, and hasn’t reached it. Take the one it has passed.',
          },
          {
            value: angle(degrees, 60 - minutes),
            title: 'You read the drum backward.',
            text: 'The drum’s numbers go up to the right. Count from the lower one.',
          },
        ],
        how: `The mark has passed ${degrees}°, and the drum is at ${minutes}: ${inWords(setting)}.`,
      },
    ],
    result: `${inWords(setting)}. That’s it.`,
    resultText: 'The degrees from the arc, and the minutes from the drum.',
  };
});

/* -------------------------------------------------- Noon by the clock */

/** Longitude from the time of noon on a Greenwich watch. */
function timedNoon(
  id: string,
  title: string,
  [year, month, date]: [number, number, number],
  late: number
): Sight {
  const there = crossing(year, month, date);
  const here = there + late;
  const gap = Math.abs(late);
  const side = late > 0 ? 'W' : 'E';
  const long = gap * 15;
  const naive = Math.abs(here - 12 * 60);
  return {
    id,
    title,
    facts: [
      ['Date', day(year, month, date)],
      ['Your noon', `${clock(here)} by the watch`],
      ['Greenwich', `Noon there was at ${clock(there)}`],
    ],
    note: 'The watch keeps Greenwich time.',
    view: 'clock',
    steps: [
      {
        ask: 'How long between the two noons?',
        hint: 'From the one in Greenwich to yours.',
        answer: gap,
        unit: 'time',
        slips: [
          {
            value: naive,
            title: 'You counted from 12:00.',
            text: `The sun doesn’t keep exact time. That day it crossed Greenwich at ${clock(there)}, so count from there.`,
          },
        ],
        how: `From ${clock(Math.min(there, here))} to ${clock(Math.max(there, here))} is ${Math.floor(gap / 60)} h ${gap % 60} min.`,
      },
      {
        ask: 'What’s your longitude?',
        hint: '15° for each hour, and 15′ for each minute.',
        answer: long,
        unit: 'angle',
        sides: ['E', 'W'],
        side,
        slips: [
          wrongSide(
            long,
            side,
            late > 0
              ? 'The sun got to Greenwich before it got to you. It moves west, so you’re west of Greenwich.'
              : 'The sun got to you before it got to Greenwich. It moves west, so you’re east of Greenwich.'
          ),
        ],
        how: `${Math.floor(gap / 60)} hours is ${Math.floor(gap / 60) * 15}°, and ${gap % 60} minutes is ${inWords((gap % 60) * 15)}: ${inWords(long)} ${side}.`,
      },
    ],
    result: `${inWords(long)} ${side}. That’s your line, north to south.`,
    resultText:
      late > 0
        ? 'Your noon came later than the one in Greenwich, so you’re west of it.'
        : 'Your noon came before the one in Greenwich, so you’re east of it.',
  };
}

/* -------------------------------------------------------- Polaris */

function polarisSight(
  id: string,
  title: string,
  place: number,
  above: number,
  when: string
): Sight {
  const height = tenth(place + above);
  const over = above > 0;
  return {
    id,
    title,
    facts: [
      ['When', when],
      ['Its height', inWords(height)],
      ['The table', `${inWords(above)} ${over ? 'above' : 'below'} the pole`],
    ],
    note: 'The height is already corrected.',
    view: 'stars',
    steps: [
      {
        ask: 'What’s your latitude?',
        hint: 'The pole’s height is your latitude, and Polaris is a little off the pole.',
        answer: place,
        unit: 'angle',
        sides: ['N', 'S'],
        side: 'N',
        slips: [
          {
            value: tenth(height + above),
            title: 'Not yet. You went the wrong way.',
            text: over
              ? 'Polaris is above the pole just now, so the pole is lower than what you measured.'
              : 'Polaris is below the pole just now, so the pole is higher than what you measured.',
          },
          {
            value: height,
            title: 'That’s the star’s height.',
            text: `Close, but it’s off the pole by ${inWords(above)}. That’s ${Math.abs(above).toFixed(0)} miles on the chart.`,
          },
          wrongSide(
            place,
            'N',
            'You can’t see Polaris from south of the equator.'
          ),
        ],
        how: `${inWords(height)} ${over ? 'less' : 'and'} ${inWords(above)} is ${latitude(place)}.`,
      },
    ],
    result: `${latitude(place)}, from one star.`,
    resultText: over
      ? 'The star was above the pole, so you took the difference off.'
      : 'The star was below the pole, so you put the difference on.',
  };
}

/* ------------------------------------------------ This week's sight */

/** The Monday a day's week starts on. */
export function mondayOf(when: Date) {
  const monday = new Date(when);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
}

const OFF_MILES = [2.4, 1.1, 3.6, 0.8, 1.9, 2.7, 4.2];

/** A new noon every Monday, the same for everybody that week. */
export function sightOfTheWeek(now = new Date()): Sight {
  const monday = mondayOf(now);
  const week = Math.round(
    Date.UTC(monday.getFullYear(), monday.getMonth(), monday.getDate()) /
      (7 * 86_400_000)
  );
  return noonOff({
    id: [monday.getFullYear(), monday.getMonth() + 1, monday.getDate()].join(
      '-'
    ),
    title: 'This week’s noon',
    light: 'Morrowick Head light',
    lightAt: angle(38 + ((week * 7) % 14), (week * 13) % 60),
    miles: OFF_MILES[week % OFF_MILES.length],
    on: [monday.getFullYear(), monday.getMonth() + 1, monday.getDate()],
    noon: 12 * 60 + ((week * 5) % 24),
    after: 'There’s another on Monday.',
  });
}

/* --------------------------------------------------------- the sets */

const FIXED: PracticeSet[] = [
  {
    slug: 'read-the-arc',
    title: 'Read the arc',
    unit: 'Reading',
    count: '8 readings',
    icon: 'ruler-combined',
    part: 'Part 2',
    line: 'Whole degrees from the arc, minutes from the drum.',
    sights: readings,
  },
  {
    slug: 'three-noons',
    title: 'Three noons',
    unit: 'Sight',
    count: '3 sights',
    icon: 'sun',
    part: 'Part 3',
    line: 'Work it on paper, then check each step.',
    sights: [
      noonOff({
        id: '1',
        title: 'Noon off Cape Hessary',
        light: 'Cape Hessary light',
        lightAt: angle(39, 30),
        miles: 2.4,
        on: [2026, 2, 11],
        noon: 12 * 60 + 18,
        after:
          'The sun was on the other side of the equator, so you took it away.',
      }),
      noonOff({
        id: '2',
        title: 'Noon off Morrowick Head',
        light: 'Morrowick Head light',
        lightAt: angle(44, 12),
        miles: -1.6,
        on: [2026, 6, 3],
        noon: 12 * 60 + 6,
        after: 'In June the sun is on your side, so you added it.',
      }),
      noonOff({
        id: '3',
        title: 'Noon off Skarrow Point',
        light: 'Skarrow Point light',
        lightAt: angle(11, 40),
        miles: 3.2,
        on: [2026, 5, 20],
        noon: 12 * 60 + 2,
        after:
          'You looked north to see it: the sun was farther north than you were.',
      }),
    ],
  },
  {
    slug: 'noon-by-the-clock',
    title: 'Noon by the clock',
    unit: 'Sight',
    count: '4 sights',
    icon: 'clock',
    part: 'Part 4',
    line: 'The time of your noon, turned into a line from north to south.',
    sights: [
      timedNoon('1', 'A noon in January', [2026, 1, 8], 200),
      timedNoon('2', 'A noon in April', [2026, 4, 1], 147),
      timedNoon('3', 'A noon in September', [2026, 9, 25], -136),
      timedNoon('4', 'A noon in October', [2026, 10, 19], 261),
    ],
  },
  {
    slug: 'a-line-from-polaris',
    title: 'A line from Polaris',
    unit: 'Sight',
    count: '3 sights',
    icon: 'star',
    part: 'Part 5',
    line: 'One star, one small correction, one latitude.',
    sights: [
      polarisSight('1', 'Polaris at dusk', angle(41, 12.6), 31.4, 'Dusk'),
      polarisSight('2', 'Polaris at dawn', angle(36, 54.2), -22, 'Dawn'),
      polarisSight('3', 'Polaris before the moon', angle(47, 3.8), 8.6, 'Dusk'),
    ],
  },
  {
    slug: 'the-corvane-passage',
    title: 'The Corvane Islands passage',
    unit: 'Day',
    count: '3 days',
    icon: 'ship',
    part: 'Part 6',
    line: 'Three noons heading south, as the sun crosses the equator.',
    sights: [
      noonOff({
        id: '1',
        title: 'Day one, out of sight of land',
        light: 'Your log’s guess',
        lightAt: angle(38, 14),
        miles: 5,
        on: [2026, 3, 19],
        noon: 12 * 60 + 11,
        after: 'A current is setting you south. Steer a little high tonight.',
      }),
      noonOff({
        id: '2',
        title: 'Day two, on the equinox',
        light: 'Your log’s guess',
        lightAt: angle(36, 50),
        miles: 3,
        on: [2026, 3, 20],
        noon: 12 * 60 + 14,
        after:
          'The sun is almost on the equator, so there’s almost nothing to allow for.',
      }),
      noonOff({
        id: '3',
        title: 'Day three, and landfall',
        light: 'The Corvane harbor light',
        lightAt: angle(35, 29),
        miles: -2,
        on: [2026, 3, 21],
        noon: 12 * 60 + 17,
        after:
          'The sun has changed sides since you left. Look for the light to the south at dusk.',
      }),
    ],
  },
];

/** Every set, with this week's sight at the end. */
export const practiceSets = (now = new Date()): PracticeSet[] => [
  ...FIXED,
  {
    slug: 'this-week',
    title: 'This week’s sight',
    unit: 'Sight',
    count: '1 sight',
    icon: 'calendar-week',
    part: 'New each Monday',
    line: 'One noon to work, the same one for the whole class.',
    sights: [sightOfTheWeek(now)],
  },
];

/* ---------------------------------------------------------- marking */

export interface Attempt {
  degrees: string;
  minutes: string;
  side?: Side;
}

export type Mark =
  | { ok: true }
  | {
      ok: false;
      empty?: boolean;
      /** Whether only the side is missing, so the numbers aren't in question. */
      side?: boolean;
      title: string;
      text: string;
    };

/** Reads one of the two boxes, or gives nothing for one that isn't a number. */
function numberIn(value: string) {
  const text = value.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(text) ? Number(text) : undefined;
}

/** Marks a step, and names the mistake where it's one we know. */
export function mark(step: Step, attempt: Attempt): Mark {
  const degrees = numberIn(attempt.degrees);
  const minutes = numberIn(attempt.minutes);
  const [big, small] =
    step.unit === 'time' ? ['hours', 'minutes'] : ['degrees', 'minutes'];
  if (degrees === undefined || minutes === undefined)
    return {
      ok: false,
      empty: true,
      title: `Fill in the ${degrees === undefined ? big : small}.`,
      text: 'Numbers only, such as 41 and 48.5.',
    };
  if (minutes >= 60)
    return {
      ok: false,
      title: 'There are only 60 minutes in it.',
      text: `Carry 60 of them over to the ${big}.`,
    };
  if (step.sides && !attempt.side)
    return {
      ok: false,
      empty: true,
      side: true,
      title: 'Which side?',
      text: `Pick ${step.sides.join(' or ')}.`,
    };
  const value = degrees * 60 + minutes;
  // Near enough for a pencil: two tenths of a minute.
  const is = (other: number) => Math.abs(value - other) < 0.25;
  if (is(step.answer) && (!step.sides || attempt.side === step.side))
    return { ok: true };
  const slip = step.slips.find(
    one =>
      is(one.value) &&
      Math.abs(one.value - step.answer) + (one.side ? 1 : 0) > 0.25 &&
      (!one.side || one.side === attempt.side)
  );
  if (slip) return { ok: false, title: slip.title, text: slip.text };
  const off = Math.abs(value - step.answer);
  return {
    ok: false,
    title: 'Not yet.',
    text:
      off <= 10
        ? 'You’re within a few minutes. Check your subtraction.'
        : `${step.hint} Watch the borrowing: there are 60 minutes in a degree, not 100.`,
  };
}
