// The invented Frostmere Valley Youth Hockey League: its age groups, towns,
// rinks, teams and rosters. Every town, rink, coach and player is made up.
// Players are children, so a player is a first name, a last initial and a
// jersey number, and nothing else is kept about one.
import type { LeagueTeam } from '../blocks/league-kit';
import { seasonOf, today } from './dates.ts';

export const LEAGUE = {
  name: 'Frostmere Valley',
  sub: 'Youth Hockey League',
  long: 'Frostmere Valley Youth Hockey League',
  email: 'hi@frostmere.example',
  /** Rounds in a regular season, and the one this weekend plays. */
  rounds: 20,
  round: 15,
};

/** This season's name and next season's, such as "2026–27". */
export const SEASON = seasonOf(today());
export const NEXT_SEASON = seasonOf(today(), true);

export type GroupId = 'u10' | 'u12' | 'u14';

export interface Group {
  id: GroupId;
  label: string;
  ages: string;
  note: string;
  /**
   * Whether the league posts scores for it. The youngest group plays for
   * the fun of it: no scores, standings or stats anywhere on the site.
   */
  scored: boolean;
  /** How old a player turns in the year a season starts, youngest first. */
  turns: [number, number];
  fee: number;
}

export const GROUPS: Group[] = [
  {
    id: 'u10',
    label: 'U10',
    ages: 'Ages 8 and 9',
    note: '6 teams · half-ice games',
    scored: false,
    turns: [8, 9],
    fee: 420,
  },
  {
    id: 'u12',
    label: 'U12',
    ages: 'Ages 10 and 11',
    note: '6 teams · full ice',
    scored: true,
    turns: [10, 11],
    fee: 520,
  },
  {
    id: 'u14',
    label: 'U14',
    ages: 'Ages 12 and 13',
    note: '6 teams · full ice',
    scored: true,
    turns: [12, 13],
    fee: 560,
  },
];

export const isGroup = (id: string | undefined): id is GroupId =>
  GROUPS.some(group => group.id === id);

export const groupOf = (id: GroupId) => GROUPS.find(group => group.id === id)!;

/** Learn to Play, the program before the age groups. */
export const LEARN_TO_PLAY = {
  label: 'Learn to Play',
  ages: 'Ages 5 to 7',
  note: 'Saturday mornings at Silverpine',
  turns: [5, 7] as [number, number],
  fee: 180,
};

export interface Rink {
  id: string;
  name: string;
  town: string;
  address: string;
  sheets: string;
  icon: string;
  amenities: string[];
  directions: string;
  parking: string;
  outdoor?: boolean;
}

export const RINKS: Rink[] = [
  {
    id: 'silverpine',
    name: 'Silverpine Ice Center',
    town: 'Silverpine',
    address: '1400 Valley Parkway, Silverpine',
    sheets: 'Two sheets, A and B',
    icon: 'building',
    amenities: ['Heated stands', 'Snack bar', 'Pro shop'],
    directions:
      'From Route 9, take the Valley Parkway exit and follow it two miles past the school. The rink is the long blue building on the right.',
    parking: 'Free lot in front, overflow behind Sheet B.',
  },
  {
    id: 'kettle-bend',
    name: 'Kettle Bend Community Rink',
    town: 'Kettle Bend',
    address: '220 River Street, Kettle Bend',
    sheets: 'One sheet',
    icon: 'building',
    amenities: ['Heated lobby', 'Skate sharpening'],
    directions:
      'Cross the river on the Main Street bridge and turn left on River Street. The rink sits behind the library.',
    parking: 'Library lot on weekends; the street on weekday nights.',
  },
  {
    id: 'birchholt',
    name: 'Birchholt Ice Barn',
    town: 'Birchholt',
    address: '88 Quarry Road, Birchholt',
    sheets: 'One sheet',
    icon: 'warehouse',
    amenities: ['Cold barn', 'Snack window'],
    directions:
      'Quarry Road leaves Route 9 at the gas station north of town. The barn is a mile up, past the orchard.',
    parking: 'Gravel lot by the barn doors.',
  },
  {
    id: 'rimeford',
    name: 'Rimeford Memorial Arena',
    town: 'Rimeford',
    address: '5 Arena Drive, Rimeford',
    sheets: 'One sheet, seats 600',
    icon: 'building',
    amenities: ['Heated stands', 'Snack bar', 'Elevator'],
    directions:
      'Follow signs for the high school from the Rimeford exit; Arena Drive is the first right after the football field.',
    parking: 'High school lot, free after 5 PM and on weekends.',
  },
  {
    id: 'cedar-notch',
    name: 'Cedar Notch Pond Rink',
    town: 'Cedar Notch',
    address: 'Town Green, Cedar Notch',
    sheets: 'Outdoor, natural ice',
    icon: 'tree',
    amenities: ['Outdoor', 'Warming hut', 'Boards and lights'],
    directions:
      'Park at the Town Hall and walk across the green. Look for the lights over the boards.',
    parking: 'Town Hall lot and along Green Street.',
    outdoor: true,
  },
];

export const rinkOf = (id: string) => RINKS.find(rink => rink.id === id)!;

/** The rink that is shut this weekend, and where its games go. */
export const CLOSURE = {
  rink: 'rimeford',
  movedTo: 'silverpine',
  sheet: 'Sheet A',
  reason: 'ice repair',
};

/** One of Bulma's colors, which a team's mark and its page's band take. */
export type Tone =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

export type TownId =
  | 'kettle-bend'
  | 'silverpine'
  | 'rimeford'
  | 'tumblewater'
  | 'birchholt'
  | 'cedar-notch';

export interface Town {
  id: TownId;
  name: string;
  /** Its teams' nickname, the same in every age group. */
  nick: string;
  short: string;
  tone: Tone;
  /** Where its teams play at home, and on which sheet where the rink has two. */
  rink: string;
  sheet?: string;
  /** The head coach of each age group's team. */
  coaches: Record<GroupId, string>;
  /** The team manager, who every team in the town shares. */
  manager: string;
}

export const TOWNS: Town[] = [
  {
    id: 'kettle-bend',
    name: 'Kettle Bend',
    nick: 'Herons',
    short: 'KB',
    tone: 'info',
    rink: 'kettle-bend',
    coaches: { u10: 'Dana Wexcombe', u12: 'Renata Holm', u14: 'Pete Sorrell' },
    manager: 'Carla Weiss',
  },
  {
    id: 'silverpine',
    name: 'Silverpine',
    nick: 'Moose',
    short: 'SP',
    tone: 'success',
    rink: 'silverpine',
    sheet: 'Sheet A',
    coaches: {
      u10: 'Lena Fairbank',
      u12: 'Marcus Delaney',
      u14: 'Owen Raske',
    },
    manager: 'Hal Brightwater',
  },
  {
    id: 'rimeford',
    name: 'Rimeford',
    nick: 'Owls',
    short: 'RF',
    tone: 'warning',
    rink: 'rimeford',
    coaches: { u10: 'Greta Lindahl', u12: 'Joanna Pike', u14: 'Amir Nassar' },
    manager: 'Noor Vance',
  },
  {
    id: 'tumblewater',
    name: 'Tumblewater',
    nick: 'Otters',
    short: 'TW',
    tone: 'primary',
    rink: 'silverpine',
    sheet: 'Sheet B',
    coaches: { u10: 'Tess Corrigan', u12: 'Tom Garrity', u14: 'Sofia Renner' },
    manager: 'Edie Stroud',
  },
  {
    id: 'birchholt',
    name: 'Birchholt',
    nick: 'Lynx',
    short: 'BH',
    tone: 'link',
    rink: 'birchholt',
    coaches: { u10: 'Cal Dorsey', u12: 'Ines Calloway', u14: 'Priya Venn' },
    manager: 'Luca Pemberton',
  },
  {
    id: 'cedar-notch',
    name: 'Cedar Notch',
    nick: 'Foxes',
    short: 'CN',
    tone: 'danger',
    rink: 'cedar-notch',
    coaches: { u10: 'Jonas Keel', u12: 'Walt Brennan', u14: 'Marta Sibley' },
    manager: 'Faye Dunmore',
  },
];

export const isTown = (id: string | undefined): id is TownId =>
  TOWNS.some(town => town.id === id);

export const townOf = (id: TownId) => TOWNS.find(town => town.id === id)!;

/** A town's home rink as a line: "Silverpine Ice Center, Sheet B". */
export function homeOf(town: Town) {
  const rink = rinkOf(town.rink).name;
  return town.sheet ? `${rink}, ${town.sheet}` : rink;
}

/**
 * A town's team in an age group, as the league blocks take a team. Its id is
 * the end of its page's address, `u12/kettle-bend`.
 */
export function teamOf(group: GroupId, id: TownId): LeagueTeam {
  const town = townOf(id);
  return {
    id: `${group}/${id}`,
    name: `${town.name} ${town.nick}`,
    short: town.short,
    tone: town.tone,
  };
}

/** The staff of a town's team in an age group. */
export function staffOf(group: GroupId, id: TownId) {
  const town = townOf(id);
  const staff = [{ name: town.coaches[group], role: 'Head coach' }];
  // The U12 Herons' bench, as the league lists it.
  if (group === 'u12' && id === 'kettle-bend') {
    staff.push(
      { name: 'Glen Abbott', role: 'Assistant coach' },
      { name: 'Mei Tanaka', role: 'Assistant coach' }
    );
  }
  staff.push({ name: town.manager, role: 'Team manager' });
  return staff;
}

/* ------------------------------------------------------------------ */
/* Seeded numbers: the rosters and the season are made up the same way  */
/* on every visit.                                                      */
/* ------------------------------------------------------------------ */

/**
 * A stream of numbers from 0 up to 1, the same for the same seed. It's
 * Mulberry32, by Tommy Ettinger (2017), dedicated to the public domain under
 * CC0 1.0: https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
 */
export function random(seed: string) {
  let state = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    state ^= seed.charCodeAt(i);
    state = Math.imul(state, 16777619);
  }
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* Rosters                                                              */
/* ------------------------------------------------------------------ */

export type Position = 'F' | 'D' | 'G';

export const POSITIONS: Record<Position, string> = {
  F: 'Forward',
  D: 'Defense',
  G: 'Goalie',
};

export interface Player {
  number: number;
  /** A first name and a last initial: "Maya R." */
  name: string;
  position: Position;
  /** C for the captain, A for an alternate. */
  letter?: 'C' | 'A';
  /** How often the made-up season has this player score. Never shown. */
  weight: number;
}

type Pinned = [number, string, Position, number, ('C' | 'A')?];

/** The players the site names in its pages, who each roster starts from. */
const PINNED: Record<string, Pinned[]> = {
  'u12/kettle-bend': [
    [2, 'Grace H.', 'D', 1.2],
    [4, 'Sam T.', 'D', 1.8],
    [5, 'Lucas V.', 'D', 0.7],
    [7, 'Maya R.', 'F', 6, 'C'],
    [8, 'Iris E.', 'F', 2.4],
    [10, 'Owen J.', 'F', 1.3],
    [11, 'Benji C.', 'F', 1.8],
    [12, 'Leo K.', 'F', 4.6, 'A'],
    [14, 'Zoe F.', 'D', 0.8],
    [15, 'Theo M.', 'F', 2.8],
    [17, 'Hana Y.', 'F', 2],
    [21, 'Caleb W.', 'D', 0.5],
    [24, 'Mira L.', 'F', 1.6],
    [30, 'Ruby S.', 'G', 0],
    [31, 'Felix O.', 'G', 0],
  ],
  'u12/silverpine': [
    [3, 'Nora B.', 'F', 5, 'C'],
    [9, 'Ava D.', 'F', 2.6],
    [19, 'Eli W.', 'F', 4.4, 'A'],
    [22, 'Jonah P.', 'F', 3.4],
    [1, 'Finn A.', 'G', 0],
  ],
  'u12/rimeford': [[31, 'Tess O.', 'G', 0]],
  'u12/tumblewater': [[1, 'Kai M.', 'G', 0]],
  'u12/birchholt': [[30, 'Bo L.', 'G', 0]],
  'u10/kettle-bend': [[15, 'Noah E.', 'F', 1]],
};

const FIRST_NAMES = [
  'Ada',
  'Amara',
  'Anton',
  'Arlo',
  'Beau',
  'Callie',
  'Cora',
  'Dario',
  'Devi',
  'Eden',
  'Elsie',
  'Emil',
  'Ezra',
  'Freya',
  'Gus',
  'Hattie',
  'Hugo',
  'Imani',
  'Isla',
  'Jude',
  'June',
  'Kenji',
  'Kira',
  'Lars',
  'Layla',
  'Lena',
  'Levi',
  'Louisa',
  'Malik',
  'Mateo',
  'Milo',
  'Nadia',
  'Nico',
  'Olive',
  'Omar',
  'Otis',
  'Pia',
  'Quinn',
  'Rafi',
  'Reese',
  'Remy',
  'Rosa',
  'Sadie',
  'Silas',
  'Skye',
  'Soren',
  'Tate',
  'Thea',
  'Uma',
  'Vera',
  'Wes',
  'Willa',
  'Wyatt',
  'Yara',
  'Zane',
];

const INITIALS = 'ABCDFGHJKLMNPRSTVW';
const GOALIE_NUMBERS = [1, 29, 30, 31, 33, 35];
const SPOTS: Position[] = [
  'D',
  'D',
  'D',
  'D',
  'D',
  'F',
  'F',
  'F',
  'F',
  'F',
  'F',
  'F',
  'F',
  'G',
  'G',
];

const rosters = new Map<string, Player[]>();

/**
 * A team's roster, by number: five on defense, eight forwards and two
 * goalies. The players the pages name come first, and the rest are made up
 * from the team's own seed.
 */
export function rosterOf(group: GroupId, town: TownId): Player[] {
  const key = `${group}/${town}`;
  const known = rosters.get(key);
  if (known) return known;
  const next = random(`roster ${key}`);
  const players: Player[] = (PINNED[key] ?? []).map(
    ([number, name, position, weight, letter]) => ({
      number,
      name,
      position,
      weight,
      letter,
    })
  );
  const open = [...SPOTS];
  for (const player of players) {
    open.splice(open.indexOf(player.position), 1);
  }
  const lettered = players.some(player => player.letter);
  for (const position of open) {
    let name = '';
    do {
      name = `${FIRST_NAMES[Math.floor(next() * FIRST_NAMES.length)]} ${
        INITIALS[Math.floor(next() * INITIALS.length)]
      }.`;
    } while (
      players.some(player => player.name.split(' ')[0] === name.split(' ')[0])
    );
    let number = 0;
    do {
      number =
        position === 'G'
          ? GOALIE_NUMBERS[Math.floor(next() * GOALIE_NUMBERS.length)]
          : 2 + Math.floor(next() * 26);
    } while (players.some(player => player.number === number));
    const weight =
      position === 'G' ? 0 : position === 'F' ? 1 + next() * 2.4 : 0.4 + next();
    players.push({ number, name, position, weight });
  }
  if (!lettered) {
    const [captain, alternate] = [...players].sort(
      (a, b) => b.weight - a.weight
    );
    captain.letter = 'C';
    alternate.letter = 'A';
  }
  players.sort((a, b) => a.number - b.number);
  rosters.set(key, players);
  return players;
}

/** A player as a game sheet names one: "Maya R. (7)". */
export const named = (player: Player) => `${player.name} (${player.number})`;
