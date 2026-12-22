// The invented Clovermead County Cornhole League: its venues, sponsors,
// teams and throwers. Every name, place and number here is made up.
import type { LeagueTeam } from '../blocks/league-kit';

export const LEAGUE = {
  name: 'Clovermead Cornhole',
  long: 'Clovermead County Cornhole League',
  county: 'Clovermead County',
  email: 'commissioner@clovermead.example',
  since: 2019,
};

export const VENUES = {
  grange: {
    name: 'Clovermead Grange Hall',
    short: 'Grange Hall',
    address: '41 Depot Road, Hollis Ferry',
    boards: 8,
  },
  taproom: {
    name: 'Hollis Ferry Taproom',
    short: 'Taproom',
    address: '9 Mill Street, Hollis Ferry',
    boards: 6,
  },
  commons: {
    name: 'Millwheel Commons Pavilion',
    short: 'Millwheel Commons',
    address: 'Shelter 3, Millwheel Commons',
    boards: 4,
  },
} as const;

export type VenueId = keyof typeof VENUES;

export const SPONSORS = [
  { name: 'Hollis Ferry Taproom', icon: 'beer-mug-empty' },
  { name: 'Clovermead Feed & Seed', icon: 'wheat-awn' },
  { name: 'Hollis Ferry Hardware', icon: 'hammer' },
  { name: 'Pennywhistle Bakery', icon: 'bread-slice' },
  { name: 'Sweetgrass Screen Printing', icon: 'shirt' },
  { name: 'Millwheel Bike Works', icon: 'bicycle' },
];

export type Division = 'Millwheel' | 'Grange';

export const DIVISIONS: Division[] = ['Millwheel', 'Grange'];

/** A thrower, with how often a bag of theirs goes in the hole or stays on the board. */
export interface Player {
  id: string;
  name: string;
  team: string;
  /** The share of bags that go in the hole, which the season is played out from. */
  holes: number;
  /** The share that stay on the board. */
  boards: number;
}

export interface Team extends LeagueTeam {
  division: Division;
  players: [Player, Player];
  /** A few words for the team's page. */
  about: string;
}

const slug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, '-');

const team = (
  id: string,
  name: string,
  short: string,
  tone: LeagueTeam['tone'],
  division: Division,
  pair: [[string, number, number], [string, number, number]],
  about: string
): Team => {
  const players = pair.map(([player, holes, boards]) => ({
    id: slug(player),
    name: player,
    team: id,
    holes,
    boards,
  })) as [Player, Player];
  return {
    id,
    name,
    short,
    tone,
    division,
    players,
    about,
    detail: `${players[0].name} & ${players[1].name}`,
  };
};

/** The twelve teams, each division in the order the season plays them out from. */
export const TEAMS: Team[] = [
  team(
    'bag-dads',
    'Bag Dads',
    'BD',
    'primary',
    'Millwheel',
    [
      ['Dana Whitlock', 0.41, 0.33],
      ['Marcus Bell', 0.34, 0.38],
    ],
    "Dana and Marcus have thrown together since the league's first spring. Practice nights are in Marcus's garage."
  ),
  team(
    'slide-rules',
    'Slide Rules',
    'SR',
    'link',
    'Millwheel',
    [
      ['Priya Natarajan', 0.37, 0.36],
      ['Owen Castellano', 0.3, 0.39],
    ],
    'Two surveyors who measure everything twice and slide every bag. Last spring’s champions.'
  ),
  team(
    'woodchucks',
    'Woodchucks',
    'WC',
    'warning',
    'Millwheel',
    [
      ['Gus Hendry', 0.32, 0.36],
      ['Rae Kowalski', 0.26, 0.41],
    ],
    'Gus builds the league’s boards in his shop, and Rae sands them. They know every bounce.'
  ),
  team(
    'airmail-carriers',
    'Airmail Carriers',
    'AC',
    'info',
    'Millwheel',
    [
      ['Tomas Reyes', 0.29, 0.37],
      ['Bea Lindqvist', 0.26, 0.39],
    ],
    'Nothing slides with these two: every throw goes for the hole on the full. It works about half the time.'
  ),
  team(
    'porch-pounders',
    'Porch Pounders',
    'PP',
    'danger',
    'Millwheel',
    [
      ['Lou Ferraro', 0.22, 0.38],
      ['Jenna Mapes', 0.2, 0.37],
    ],
    'Neighbors on Mill Street who started on a porch and never changed their throw.'
  ),
  team(
    'drop-shots',
    'The Drop Shots',
    'DS',
    'success-soft',
    'Millwheel',
    [
      ['Hank Oduya', 0.18, 0.36],
      ['Celia Brandt', 0.16, 0.35],
    ],
    'New this fall, and the first to the Grange Hall every Thursday to practice.'
  ),
  team(
    'board-meeting',
    'Board Meeting',
    'BM',
    'success',
    'Grange',
    [
      ['Nadia Pruitt', 0.42, 0.31],
      ['Carl Osei', 0.33, 0.37],
    ],
    'Nadia and Carl share an office and a standing Thursday appointment nobody else is invited to.'
  ),
  team(
    'hole-patrol',
    'Hole Patrol',
    'HP',
    'dark',
    'Grange',
    [
      ['Wes Tamura', 0.36, 0.34],
      ['Ivy Calder', 0.29, 0.4],
    ],
    'Wes blocks and Ivy pushes them through. Finalists two springs ago.'
  ),
  team(
    'corn-fed',
    'Corn Fed',
    'CF',
    'warning-soft',
    'Grange',
    [
      ['Ray Dunleavy', 0.31, 0.38],
      ['Mo Haddad', 0.24, 0.41],
    ],
    'Ray and Mo farm on either side of Depot Road and settle most things on a board.'
  ),
  team(
    'sack-attack',
    'Sack Attack',
    'SA',
    'danger-soft',
    'Grange',
    [
      ['Kit Moreland', 0.28, 0.38],
      ['Gabe Ostrowski', 0.23, 0.38],
    ],
    'Streaky, loud and good fun to play. They beat somebody they shouldn’t every season.'
  ),
  team(
    'lucky-kernels',
    'The Lucky Kernels',
    'LK',
    'link-soft',
    'Grange',
    [
      ['June Ashworth', 0.25, 0.4],
      ['Pete Novak', 0.21, 0.37],
    ],
    'June keeps the score sheet for everyone, and Pete brings the snacks.'
  ),
  team(
    'kernel-panic',
    'Kernel Panic',
    'KP',
    'info-soft',
    'Grange',
    [
      ['Sam Abernathy', 0.19, 0.36],
      ['Lena Brooks', 0.17, 0.36],
    ],
    'Two programmers who joined for the name and stayed for the taproom.'
  ),
];

export const PLAYERS: Player[] = TEAMS.flatMap(t => t.players);

export const teamById = (id: string) => TEAMS.find(t => t.id === id);

export const playerById = (id: string) => PLAYERS.find(p => p.id === id);

/** A team that must exist, for the data's own lookups. */
export const team$ = (id: string): Team => {
  const found = teamById(id);
  if (!found) throw new Error(`No team ${id}`);
  return found;
};

/** A place in a bracket or a fixture nobody has won yet. */
export const placeholderTeam = (name: string): LeagueTeam => ({
  id: `tbd-${slug(name)}`,
  name,
  short: '?',
  tone: 'primary-soft',
});

export const isPlaceholder = (t: LeagueTeam) => t.id.startsWith('tbd-');
