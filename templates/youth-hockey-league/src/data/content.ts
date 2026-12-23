// What the league office writes: the news and the tournaments. Every date
// is counted from this weekend, so the site reads as this week's whenever it
// is opened.
import { day, daySpan, fullMonthDay, weekday } from './dates.ts';
import { CLOSURE, NEXT_SEASON, rinkOf, type GroupId } from './league.ts';

export type Tone = 'primary' | 'info' | 'success' | 'warning' | 'danger';

/* ------------------------------------------------------------------ */
/* Tournaments                                                          */
/* ------------------------------------------------------------------ */

export interface PoolRow {
  town: string;
  record: string;
  points: number;
}

export interface CupSide {
  town: string;
  seed: string;
  score?: number;
}

export interface CupGroup {
  /** Two pools of three: each team plays the others in its pool. */
  pools?: { name: string; rows: PoolRow[] }[];
  /** The semifinals, top to bottom, and the final, once they're played. */
  semifinals?: [CupSide, CupSide, string][];
  final?: [CupSide, CupSide, string];
}

export interface Tournament {
  id: string;
  name: string;
  first: Date;
  last: Date;
  where: string;
  rink: string;
  groups: string[];
  text: string;
  intro: string;
  state: 'next' | 'later' | 'fun' | 'played';
  /** The age groups with a bracket. The youngest plays a festival, with none. */
  brackets?: Partial<Record<GroupId, CupGroup>>;
  /** Seeds its bracket from the standings as they are today. */
  fromStandings?: boolean;
  facts?: [string, string][];
}

const side = (town: string, seed: string, score?: number): CupSide => ({
  town,
  seed,
  score,
});

/** The ones to come by date, then the one already played. */
export const TOURNAMENTS: Tournament[] = [
  {
    id: 'holiday-cup',
    name: 'Frostmere Holiday Cup',
    first: day(8),
    last: day(10),
    where: 'Silverpine Ice Center, both sheets',
    rink: 'silverpine',
    groups: ['U10', 'U12', 'U14'],
    text: 'Pool games, then semifinals and finals.',
    intro:
      'Three days of pool games and playoffs over the break, for every U10, U12 and U14 team in the valley.',
    state: 'next',
    facts: [
      ['location-dot', 'Silverpine Ice Center, both sheets'],
      ['people-group', '18 teams, three age groups'],
      ['hockey-puck', '36 games over three days'],
      ['mug-hot', 'Snack bar run by Silverpine families'],
    ],
    brackets: {
      u12: {
        pools: [
          {
            name: 'Pool A',
            rows: ['kettle-bend', 'tumblewater', 'cedar-notch'].map(town => ({
              town,
              record: '0–0–0',
              points: 0,
            })),
          },
          {
            name: 'Pool B',
            rows: ['silverpine', 'rimeford', 'birchholt'].map(town => ({
              town,
              record: '0–0–0',
              points: 0,
            })),
          },
        ],
      },
      u14: {
        pools: [
          {
            name: 'Pool A',
            rows: ['silverpine', 'rimeford', 'tumblewater'].map(town => ({
              town,
              record: '0–0–0',
              points: 0,
            })),
          },
          {
            name: 'Pool B',
            rows: ['kettle-bend', 'birchholt', 'cedar-notch'].map(town => ({
              town,
              record: '0–0–0',
              points: 0,
            })),
          },
        ],
      },
    },
  },
  {
    id: 'pond-shinny-day',
    name: 'Pond Shinny Day',
    first: day(57),
    last: day(57),
    where: 'Cedar Notch Pond Rink',
    rink: 'cedar-notch',
    groups: ['All ages'],
    text: 'Mixed teams on the outdoor rink. No scores, hot cocoa.',
    intro:
      'One Sunday on the pond: every age group mixed into teams by the color of a borrowed jersey, games to no score at all, and cocoa in the warming hut. Parents are welcome on the ice for the last hour.',
    state: 'fun',
    facts: [
      ['location-dot', 'Cedar Notch Pond Rink, on the Town Green'],
      ['cloud-sun', 'Weather call by 7 AM on the day'],
      ['mug-hot', 'Cocoa and soup in the warming hut'],
      ['people-group', 'Every age group, mixed teams'],
    ],
  },
  {
    id: 'valley-cup',
    name: 'Valley Cup playoffs',
    first: day(77),
    last: day(78),
    where: 'Kettle Bend and Silverpine',
    rink: 'kettle-bend',
    groups: ['U12', 'U14'],
    text: 'The top four teams in each age group. U10 plays a festival.',
    intro:
      'The season ends here: the top four teams in U12 and U14 play semifinals on Saturday and the finals on Sunday. The bracket below is how it would be seeded if the season ended today.',
    state: 'later',
    fromStandings: true,
    brackets: { u12: {}, u14: {} },
  },
  {
    id: 'harvest-cup',
    name: 'Harvest Cup',
    first: day(-22),
    last: day(-20),
    where: 'Silverpine Ice Center',
    rink: 'silverpine',
    groups: ['U10', 'U12', 'U14'],
    text: 'Champions: Herons in U12, Moose in U14.',
    intro:
      'Three days at Silverpine Ice Center: two pools of three, then semifinals and a final in each age group.',
    state: 'played',
    brackets: {
      u12: {
        pools: [
          {
            name: 'Pool A',
            rows: [
              { town: 'kettle-bend', record: '2–0–0', points: 4 },
              { town: 'tumblewater', record: '1–1–0', points: 2 },
              { town: 'cedar-notch', record: '0–2–0', points: 0 },
            ],
          },
          {
            name: 'Pool B',
            rows: [
              { town: 'silverpine', record: '1–0–1', points: 3 },
              { town: 'rimeford', record: '1–0–1', points: 3 },
              { town: 'birchholt', record: '0–2–0', points: 0 },
            ],
          },
        ],
        semifinals: [
          [
            side('kettle-bend', 'A1', 5),
            side('rimeford', 'B2', 2),
            '2:00 PM · Sheet A',
          ],
          [
            side('silverpine', 'B1', 3),
            side('tumblewater', 'A2', 2),
            '2:00 PM · Sheet B · OT',
          ],
        ],
        final: [
          side('kettle-bend', 'A1', 3),
          side('silverpine', 'B1', 1),
          '1:00 PM · Sheet A',
        ],
      },
      u14: {
        pools: [
          {
            name: 'Pool A',
            rows: [
              { town: 'silverpine', record: '2–0–0', points: 4 },
              { town: 'rimeford', record: '1–1–0', points: 2 },
              { town: 'tumblewater', record: '0–2–0', points: 0 },
            ],
          },
          {
            name: 'Pool B',
            rows: [
              { town: 'kettle-bend', record: '1–0–1', points: 3 },
              { town: 'birchholt', record: '1–0–1', points: 3 },
              { town: 'cedar-notch', record: '0–2–0', points: 0 },
            ],
          },
        ],
        semifinals: [
          [
            side('silverpine', 'A1', 4),
            side('birchholt', 'B2', 1),
            '4:00 PM · Sheet A',
          ],
          [
            side('kettle-bend', 'B1', 2),
            side('rimeford', 'A2', 3),
            '4:00 PM · Sheet B',
          ],
        ],
        final: [
          side('silverpine', 'A1', 4),
          side('rimeford', 'A2', 2),
          '3:00 PM · Sheet A',
        ],
      },
    },
  },
];

export const tournamentOf = (id: string | undefined) =>
  TOURNAMENTS.find(tournament => tournament.id === id);

export const HOLIDAY_CUP = TOURNAMENTS[0];

/* ------------------------------------------------------------------ */
/* News                                                                 */
/* ------------------------------------------------------------------ */

export type NewsCategory =
  'Rinks' | 'Tournaments' | 'League' | 'Coaching' | 'Community' | 'Games';

/** A drawing an article can take, which `NewsArt` paints. */
export type NewsScene =
  'rink' | 'cup-rink' | 'clinic-rink' | 'desk' | 'snack-bar' | 'medal';

export interface Article {
  slug: string;
  category: NewsCategory;
  title: string;
  summary: string;
  date: Date;
  /** The drawing over it, one of `NewsArt`'s. */
  scene: NewsScene;
  tone: Tone | 'grey';
  author: { name: string; role: string };
  body: string[];
  /** A second heading, with the list under it. */
  heading?: string;
  points?: string[];
  /** Where the article sends its reader, as buttons. */
  links: { label: string; icon: string; to: string }[];
}

const closed = rinkOf(CLOSURE.rink).name;
const movedTo = rinkOf(CLOSURE.movedTo).name;
const cup = TOURNAMENTS[0];
const OFFICE = { name: 'League office', role: 'Frostmere Valley' };

export const NEWS: Article[] = [
  {
    slug: 'rimeford-arena-closes-for-ice-repair',
    category: 'Rinks',
    title: `${closed} closes this weekend for ice repair`,
    summary: `Saturday and Sunday games move to Silverpine, ${CLOSURE.sheet}, at the same times.`,
    date: day(-4),
    scene: 'rink',
    tone: 'danger',
    author: OFFICE,
    body: [
      `A coolant line under the ice at ${closed} needs replacing, and the arena is closed on ${weekday(day(0))} and ${weekday(day(1))} while the crew takes up a section of the floor.`,
      `Every game on its schedule this weekend moves to ${movedTo}, ${CLOSURE.sheet}, at the time it was already set for. Nothing else about the weekend changes, and the schedule shows each moved game with a note.`,
    ],
    heading: 'What changes for Rimeford families',
    points: [
      'Practices on Thursday and Friday go ahead as usual: the repair starts after Friday night.',
      'The snack bar at Rimeford is shut for the weekend. Silverpine’s is open both days.',
      'The arena reopens on Monday, with the ice a little faster than before.',
    ],
    links: [
      { label: 'Open the schedule', icon: 'calendar-days', to: '/schedule' },
      { label: 'Directions to Silverpine', icon: 'location-dot', to: '/rinks' },
    ],
  },
  {
    slug: 'holiday-cup-schedule',
    category: 'Tournaments',
    title: 'The Holiday Cup schedule is out',
    summary: `Pools, game times and the snack bar sign-up for ${daySpan(cup.first, cup.last)}.`,
    date: day(-5),
    scene: 'cup-rink',
    tone: 'warning',
    author: { name: 'Paula Brandvold', role: 'Tournament director' },
    body: [
      `Eighteen teams, three age groups, both sheets at Silverpine: the Holiday Cup runs ${weekday(cup.first)}, ${fullMonthDay(cup.first)} to ${weekday(cup.last)}, ${fullMonthDay(cup.last)}, and every game time is now on the schedule.`,
      `Each age group plays two pools of three. Every team plays its pool on ${weekday(cup.first)} and ${weekday(day(9))}, and the top two in each pool meet in ${weekday(cup.last)}'s semifinals, with the finals that afternoon. U10 plays its usual half-ice festival with no bracket.`,
    ],
    heading: 'What families need to know',
    points: [
      'Arrive forty-five minutes before your first game; locker rooms open an hour before.',
      'The snack bar needs two volunteers a shift. Sign up from Your family.',
      'Parking fills by nine. The overflow lot behind Sheet B has a shuttle path.',
    ],
    links: [
      {
        label: 'Open the tournament',
        icon: 'trophy',
        to: '/tournaments/holiday-cup',
      },
      { label: 'Directions to Silverpine', icon: 'location-dot', to: '/rinks' },
    ],
  },
  {
    slug: 'registration-opens',
    category: 'League',
    title: `Registration for ${NEXT_SEASON} opens with an early rate`,
    summary:
      'Forty dollars off every program for the first ten weeks, and a second-child discount.',
    date: day(-9),
    scene: 'desk',
    tone: 'info',
    author: OFFICE,
    body: [
      `Registration for the ${NEXT_SEASON} season is open. A family that registers in the first ten weeks takes forty dollars off every program, and a second child in the same family takes fifty more off theirs.`,
      'Nothing is paid when you register. Fees are paid at the rink on the day of the evaluation skate, by card or check at the office window, or later by arrangement with the office.',
    ],
    heading: 'Before you start',
    points: [
      'Have each player’s birth date to hand: it sets the program.',
      'Players join the team for the town they live in.',
      'Ask about financial help on the form and the office writes to you privately.',
    ],
    links: [
      { label: 'Register a player', icon: 'pen-to-square', to: '/register' },
    ],
  },
  {
    slug: 'goalie-parents-clinic',
    category: 'Coaching',
    title: 'A clinic for first-year goalie parents',
    summary:
      'What to buy, what to borrow, and how to strap pads on in under five minutes.',
    date: day(-13),
    scene: 'clinic-rink',
    tone: 'success',
    author: { name: 'Glen Abbott', role: 'Goalie coach' },
    body: [
      'Your skater came home and said they want to play in net. Before you buy anything, come to the lobby at Kettle Bend Community Rink an hour before Friday’s practice.',
      'We bring the league’s loaner sets, show how each piece goes on and in what order, and send every new goalie home with pads that fit for the season, at no cost.',
    ],
    heading: 'What we cover',
    points: [
      'The three things worth buying new, and everything that is fine second-hand.',
      'Getting dressed: the order that saves ten minutes.',
      'What a goalie needs from a parent after a hard game.',
    ],
    links: [{ label: 'Find the rink', icon: 'location-dot', to: '/rinks' }],
  },
  {
    slug: 'volunteers-of-the-month',
    category: 'Community',
    title: 'Volunteers of the month: the Silverpine snack bar crew',
    summary:
      'Three hundred cups of cocoa at the Harvest Cup, and not one complaint.',
    date: day(-17),
    scene: 'snack-bar',
    tone: 'grey',
    author: OFFICE,
    body: [
      'The Harvest Cup put thirty-six games on two sheets in three days, and the snack bar at Silverpine was open for every one of them.',
      'The crew of Silverpine families who ran it poured about three hundred cups of cocoa, kept the soup hot through Sunday’s finals and handed the league a tidy sum for the loaner gear fund.',
    ],
    heading: 'How to join in',
    points: [
      'Every family gives ten volunteer hours a season.',
      'Scorekeeping and the clock count double at tournaments.',
      'Your hours so far are on Your family.',
    ],
    links: [{ label: 'Your family', icon: 'house-user', to: '/family' }],
  },
  {
    slug: 'harvest-cup-champions',
    category: 'Games',
    title: 'Harvest Cup: Herons take U12, Moose take U14',
    summary: 'Both finals were decided by two goals. U10 played its festival.',
    date: day(-19),
    scene: 'medal',
    tone: 'info',
    author: { name: 'Paula Brandvold', role: 'Tournament director' },
    body: [
      'The Kettle Bend Herons won the U12 Harvest Cup on Sunday, beating the Silverpine Moose 3 to 1 in the final after going through their pool without a loss.',
      'In U14 the Silverpine Moose beat the Rimeford Owls 4 to 2. Rimeford had come through a one-goal semifinal the day before. The U10 teams played their half-ice festival on Sheet B all weekend, with no scores kept.',
    ],
    links: [
      {
        label: 'See the brackets',
        icon: 'sitemap',
        to: '/tournaments/harvest-cup',
      },
    ],
  },
];

export const articleOf = (slug: string | undefined) =>
  NEWS.find(article => article.slug === slug);

/* ------------------------------------------------------------------ */
/* The family the signed-in pages show                                  */
/* ------------------------------------------------------------------ */

export interface Child {
  id: string;
  first: string;
  last: string;
  number: number;
  group: GroupId;
  town: 'kettle-bend';
}

/**
 * The two players every demo account's family has. A real league reads a
 * family's players from its registrar, for the account that is signed in.
 */
export const CHILDREN: Child[] = [
  {
    id: 'iris',
    first: 'Iris',
    last: 'Ellery',
    number: 8,
    group: 'u12',
    town: 'kettle-bend',
  },
  {
    id: 'noah',
    first: 'Noah',
    last: 'Ellery',
    number: 15,
    group: 'u10',
    town: 'kettle-bend',
  },
];

/** The child whose registration came in before the site was opened. */
export const SIGNED_UP = 'noah';

/** A week's practices, by age group: the day counted from Saturday, and the time. */
export const PRACTICES: Record<GroupId, [number, string]> = {
  u10: [-2, '6:00 PM'],
  u12: [-1, '5:15 PM'],
  u14: [-3, '7:00 PM'],
};

export const VOLUNTEER = { done: 6, asked: 10 };

/** Next season's dates, counted from this weekend. */
export const NEXT = {
  earlyRateEnds: day(65),
  evaluation: day(266),
  placement: day(274),
  practices: day(282),
};
