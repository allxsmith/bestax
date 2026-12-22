// The season: every game of each age group, made up from a seed so each
// visit sees the same one, and everything the site counts from it. The table,
// a team's record, a player's line and the leaders are all worked out from
// the game sheets here, so no two pages can disagree. A real league reads
// its games from its scheduler and its scorekeepers instead.
//
// The youngest group has a schedule and nothing else: no game of a group
// that isn't `scored` ever gets a sheet, so there is no score to show.
import { day, today } from './dates.ts';
import {
  CLOSURE,
  GROUPS,
  LEAGUE,
  TOWNS,
  groupOf,
  named,
  random,
  rinkOf,
  rosterOf,
  townOf,
  type GroupId,
  type Player,
  type TownId,
} from './league.ts';

export type Period = '1st' | '2nd' | '3rd' | 'OT';
export const PERIODS: Period[] = ['1st', '2nd', '3rd', 'OT'];

export interface Goal {
  period: Period;
  /** Minutes and seconds into the period: "8:21". */
  time: string;
  team: TownId;
  scorer: Player;
  assists: Player[];
  tag?: 'Power play' | 'Game winner';
}

export interface Penalty {
  period: Period;
  time: string;
  team: TownId;
  player: Player;
  call: string;
  minutes: number;
}

export interface Side {
  town: TownId;
  score: number;
  /** Goals and shots in each period, overtime last where it was played. */
  goals: number[];
  shots: number[];
  goalie: Player;
}

/** What the scorekeeper wrote down for a finished game. */
export interface Sheet {
  home: Side;
  away: Side;
  /** Whether it went to overtime, and whether it stayed tied after it. */
  overtime: boolean;
  tie: boolean;
  goals: Goal[];
  penalties: Penalty[];
}

export interface Game {
  /** The end of its page's address: "game-40". */
  id: string;
  number: number;
  group: GroupId;
  round: number;
  date: Date;
  time: string;
  home: TownId;
  away: TownId;
  rink: string;
  /** A line under the rink: its sheet, or where the game moved from. */
  rinkDetail?: string;
  /** A warning under that, such as an outdoor rink's weather call. */
  warning?: string;
  /** The scorekeeper's sheet, once it's played, in a group that posts scores. */
  sheet?: Sheet;
}

/**
 * Who meets whom, home team first: five rounds in which every team plays
 * every other once. The season runs through them four times, swapping home
 * and away each time.
 */
const MEETINGS: Record<string, [TownId, TownId][]> = {
  a: [
    ['silverpine', 'kettle-bend'],
    ['rimeford', 'cedar-notch'],
    ['tumblewater', 'birchholt'],
  ],
  b: [
    ['rimeford', 'kettle-bend'],
    ['birchholt', 'silverpine'],
    ['cedar-notch', 'tumblewater'],
  ],
  c: [
    ['kettle-bend', 'tumblewater'],
    ['silverpine', 'rimeford'],
    ['birchholt', 'cedar-notch'],
  ],
  d: [
    ['kettle-bend', 'birchholt'],
    ['silverpine', 'cedar-notch'],
    ['rimeford', 'tumblewater'],
  ],
  e: [
    ['kettle-bend', 'cedar-notch'],
    ['silverpine', 'tumblewater'],
    ['rimeford', 'birchholt'],
  ],
};

/** Each group's order through the meetings, and when its three games start. */
const PLAN: Record<
  GroupId,
  { order: string; slots: [number, string][]; strength: number[] }
> = {
  u10: {
    order: 'dabce',
    slots: [
      [0, '8:45 AM'],
      [0, '9:30 AM'],
      [1, '10:15 AM'],
    ],
    strength: [],
  },
  u12: {
    order: 'cdeab',
    slots: [
      [0, '10:00 AM'],
      [0, '11:30 AM'],
      [1, '9:00 AM'],
    ],
    // One for each town, in the towns' order: how strong the made-up season
    // plays its team.
    strength: [1, 0.8, 0.45, 0.3, 0, -0.4],
  },
  u14: {
    order: 'bcdea',
    slots: [
      [0, '1:15 PM'],
      [0, '3:00 PM'],
      [1, '12:30 PM'],
    ],
    strength: [0.5, 0.8, 0.1, -0.3, 0.6, 0],
  },
};

/**
 * The Saturday of a round, in days from this weekend's. The round being
 * played is this weekend. The weekend after it is the Holiday Cup's and the
 * one three weeks back was the Harvest Cup's, and neither has league games.
 */
function saturdayOf(round: number) {
  const weeks = round - LEAGUE.round;
  if (weeks > 0) return (weeks + 1) * 7;
  return (weeks <= -3 ? weeks - 1 : weeks) * 7;
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** A count that averages `mean`, the way goals in a game fall. */
function count(next: () => number, mean: number) {
  const limit = Math.exp(-mean);
  let product = next();
  let n = 0;
  while (product > limit && n < 7) {
    product *= next();
    n += 1;
  }
  return n;
}

function pick<T>(next: () => number, items: T[], weight: (item: T) => number) {
  const total = items.reduce((sum, item) => sum + weight(item), 0);
  let at = next() * total;
  for (const item of items) {
    at -= weight(item);
    if (at <= 0) return item;
  }
  return items[items.length - 1];
}

const CALLS = ['Tripping', 'Hooking', 'Holding', 'Interference', 'Slashing'];

/** The Herons' overtime win at Silverpine, as its scorekeeper wrote it. */
const OVERTIME_WIN: [Period, number, TownId, number, number[], Goal['tag']?][] =
  [
    ['1st', 501, 'kettle-bend', 7, [12, 4]],
    ['2nd', 190, 'silverpine', 19, [3]],
    ['2nd', 595, 'silverpine', 3, [19, 22], 'Power play'],
    ['2nd', 782, 'kettle-bend', 15, [7]],
    ['3rd', 400, 'silverpine', 9, []],
    ['3rd', 738, 'kettle-bend', 12, [7, 2]],
    ['OT', 167, 'kettle-bend', 7, [4], 'Game winner'],
  ];

function pinnedSheet(group: GroupId): Sheet {
  const player = (town: TownId, number: number) =>
    rosterOf(group, town).find(one => one.number === number)!;
  const goals: Goal[] = OVERTIME_WIN.map(
    ([period, seconds, team, scorer, assists, tag]) => ({
      period,
      time: clock(seconds),
      team,
      scorer: player(team, scorer),
      assists: assists.map(number => player(team, number)),
      tag,
    })
  );
  return {
    home: {
      town: 'silverpine',
      score: 3,
      goals: [0, 2, 1, 0],
      shots: [7, 10, 9, 1],
      goalie: player('silverpine', 1),
    },
    away: {
      town: 'kettle-bend',
      score: 4,
      goals: [1, 1, 1, 1],
      shots: [9, 11, 8, 3],
      goalie: player('kettle-bend', 30),
    },
    overtime: true,
    tie: false,
    goals,
    penalties: [
      {
        period: '2nd',
        time: '8:30',
        team: 'kettle-bend',
        player: player('kettle-bend', 10),
        call: 'Tripping',
        minutes: 2,
      },
      {
        period: '3rd',
        time: '4:12',
        team: 'silverpine',
        player: player('silverpine', 22),
        call: 'Hooking',
        minutes: 2,
      },
    ],
  };
}

/** Which made-up season each scored group plays. */
const SEEDS: Partial<Record<GroupId, number>> = { u12: 32, u14: 14 };

/** A finished game's sheet, made up from the game's own seed. */
function playSheet(group: GroupId, game: Game): Sheet {
  const next = random(`sheet ${SEEDS[group]} ${group} ${game.number}`);
  const { strength } = PLAN[group];
  const edge =
    strength[TOWNS.findIndex(town => town.id === game.home)] -
    strength[TOWNS.findIndex(town => town.id === game.away)];
  const scored = {
    home: count(next, Math.max(0.6, 3.1 + edge * 1.15)),
    away: count(next, Math.max(0.6, 2.9 - edge * 1.15)),
  };
  const overtime = scored.home === scored.away;
  // Three-on-three overtime settles a little under half the tied games.
  let winner: 'home' | 'away' | null = null;
  if (overtime && next() < 0.45) {
    winner = next() < 0.5 + edge * 0.25 ? 'home' : 'away';
  }
  const goals: Goal[] = [];
  const skaters = (town: TownId) =>
    rosterOf(group, town).filter(player => player.position !== 'G');
  const score = (side: 'home' | 'away', period: Period, limit: number) => {
    const town = game[side];
    const scorer = pick(next, skaters(town), player => player.weight);
    const assists: Player[] = [];
    const helpers = Math.floor(next() * 3);
    while (assists.length < helpers) {
      const helper = pick(next, skaters(town), player => 0.6 + player.weight);
      if (helper !== scorer && !assists.includes(helper)) assists.push(helper);
    }
    goals.push({
      period,
      time: clock(20 + Math.floor(next() * (limit - 40))),
      team: town,
      scorer,
      assists,
      tag: period !== 'OT' && next() < 0.14 ? 'Power play' : undefined,
    });
  };
  for (const side of ['home', 'away'] as const) {
    for (let i = 0; i < scored[side]; i++) {
      score(side, PERIODS[Math.floor(next() * 3)], 900);
    }
  }
  if (winner) score(winner, 'OT', 300);
  const seconds = (goal: Goal) => {
    const [minutes, rest] = goal.time.split(':').map(Number);
    return PERIODS.indexOf(goal.period) * 1000 + minutes * 60 + rest;
  };
  goals.sort((a, b) => seconds(a) - seconds(b));

  const side = (which: 'home' | 'away'): Side => {
    const town = game[which];
    const periods = PERIODS.slice(0, overtime ? 4 : 3);
    const byPeriod = periods.map(
      period =>
        goals.filter(goal => goal.team === town && goal.period === period)
          .length
    );
    const goalies = rosterOf(group, town).filter(
      player => player.position === 'G'
    );
    return {
      town,
      score: byPeriod.reduce((sum, n) => sum + n, 0),
      goals: byPeriod,
      shots: byPeriod.map((n, i) =>
        i === 3 ? n + Math.floor(next() * 3) : n + 5 + Math.floor(next() * 6)
      ),
      goalie: goalies[next() < 0.65 ? 0 : 1],
    };
  };
  const home = side('home');
  const away = side('away');
  // The game winner is the goal that put the winning side one past what the
  // other finished with.
  if (home.score !== away.score) {
    const won = home.score > away.score ? home : away;
    const lost = won === home ? away : home;
    const deciding = goals.filter(goal => goal.team === won.town)[lost.score];
    deciding.tag = 'Game winner';
  }
  const penalties: Penalty[] = [];
  const calls = Math.floor(next() * 4);
  for (let i = 0; i < calls; i++) {
    const town = next() < 0.5 ? game.home : game.away;
    penalties.push({
      period: PERIODS[Math.floor(next() * 3)],
      time: clock(20 + Math.floor(next() * 860)),
      team: town,
      player: pick(next, skaters(town), () => 1),
      call: CALLS[Math.floor(next() * CALLS.length)],
      minutes: 2,
    });
  }
  penalties.sort(
    (a, b) =>
      PERIODS.indexOf(a.period) - PERIODS.indexOf(b.period) ||
      a.time.localeCompare(b.time, undefined, { numeric: true })
  );
  return {
    home,
    away,
    overtime,
    tie: home.score === away.score,
    goals,
    penalties,
  };
}

const seasons = new Map<GroupId, Game[]>();

/** Every game of a group's season, in order. */
export function gamesOf(group: GroupId): Game[] {
  const known = seasons.get(group);
  if (known) return known;
  const { order, slots } = PLAN[group];
  const games: Game[] = [];
  for (let round = 1; round <= LEAGUE.rounds; round++) {
    const cycle = Math.floor((round - 1) / 5);
    const meetings = MEETINGS[order[(round - 1) % 5]];
    meetings.forEach(([first, second], slot) => {
      // Home and away swap each time through the meetings.
      const [home, away] = cycle % 2 === 0 ? [first, second] : [second, first];
      const town = townOf(home);
      const number = (round - 1) * 3 + slot + 1;
      const game: Game = {
        id: `game-${number}`,
        number,
        group,
        round,
        date: day(saturdayOf(round) + slots[slot][0]),
        time: slots[slot][1],
        home,
        away,
        rink: town.rink,
        rinkDetail: town.sheet,
      };
      if (round === LEAGUE.round && game.rink === CLOSURE.rink) {
        game.rink = CLOSURE.movedTo;
        game.rinkDetail = `${CLOSURE.sheet} · moved from ${townOf(home).name}`;
      }
      if (round >= LEAGUE.round && rinkOf(game.rink).outdoor) {
        game.warning = 'Outdoor ice: weather call by 7 AM';
      }
      games.push(game);
    });
  }
  if (groupOf(group).scored) {
    for (const game of games) {
      if (game.round >= LEAGUE.round) continue;
      const pinned =
        group === 'u12' && game.round === LEAGUE.round - 1 && game.number % 3;
      game.sheet = pinned === 1 ? pinnedSheet(group) : playSheet(group, game);
    }
  }
  seasons.set(group, games);
  return games;
}

/** A group's finished games, newest first. Empty for a group with no scores. */
export const resultsOf = (group: GroupId) =>
  gamesOf(group)
    .filter(game => game.sheet)
    .reverse();

/** Whether a game's day has passed. This weekend's Saturday games have by its Sunday, with no sheet yet. */
export const isPlayed = (game: Game) =>
  game.round < LEAGUE.round || game.date < today();

/** A group's games still to play, soonest first. */
export const upcomingOf = (group: GroupId) =>
  gamesOf(group).filter(game => !isPlayed(game));

/** A group's games this weekend. */
export const weekendOf = (group: GroupId) =>
  gamesOf(group).filter(game => game.round === LEAGUE.round);

export const gameOf = (group: GroupId, id: string | undefined) =>
  gamesOf(group).find(game => game.id === id);

/** A team's next game. */
export const nextGameOf = (group: GroupId, town: TownId) =>
  upcomingOf(group).find(game => game.home === town || game.away === town);

/** How a finished game ended, as a schedule says it: "Final", "Final · OT". */
export function statusOf(sheet: Sheet) {
  if (sheet.tie) return 'Final · tie';
  return sheet.overtime ? 'Final · OT' : 'Final';
}

/* ------------------------------------------------------------------ */
/* What the sheets add up to                                            */
/* ------------------------------------------------------------------ */

export interface TeamRecord {
  town: TownId;
  played: number;
  won: number;
  lost: number;
  tied: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  /** Its results, oldest first, as letters: "WLTWW". */
  results: string;
  /** Its points after each game, for the season's line. */
  climb: number[];
  penaltyMinutes: number;
}

/**
 * A scored group's table, best first: two points for a win and one for a
 * tie, then goal difference, then goals scored. A group with no scores has
 * no table, and this gives `null` for it.
 */
export function tableOf(group: GroupId): TeamRecord[] | null {
  if (!groupOf(group).scored) return null;
  const rows = new Map<TownId, TeamRecord>(
    TOWNS.map(town => [
      town.id,
      {
        town: town.id,
        played: 0,
        won: 0,
        lost: 0,
        tied: 0,
        points: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        results: '',
        climb: [],
        penaltyMinutes: 0,
      },
    ])
  );
  for (const { sheet } of gamesOf(group)) {
    if (!sheet) continue;
    for (const [mine, theirs] of [
      [sheet.home, sheet.away],
      [sheet.away, sheet.home],
    ]) {
      const row = rows.get(mine.town)!;
      const result =
        mine.score > theirs.score ? 'W' : mine.score < theirs.score ? 'L' : 'T';
      row.played += 1;
      row.won += result === 'W' ? 1 : 0;
      row.lost += result === 'L' ? 1 : 0;
      row.tied += result === 'T' ? 1 : 0;
      row.points += result === 'W' ? 2 : result === 'T' ? 1 : 0;
      row.goalsFor += mine.score;
      row.goalsAgainst += theirs.score;
      row.results += result;
      row.climb.push(row.points);
    }
    for (const penalty of sheet.penalties) {
      rows.get(penalty.team)!.penaltyMinutes += penalty.minutes;
    }
  }
  return [...rows.values()].sort(
    (a, b) =>
      b.points - a.points ||
      b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) ||
      b.goalsFor - a.goalsFor
  );
}

/** "10–2–2" */
export const recordLine = (row: TeamRecord) =>
  `${row.won}–${row.lost}–${row.tied}`;

const PLACES = ['1st', '2nd', '3rd', '4th', '5th', '6th'];

/** A team's place in its table, "1st", and its row. */
export function placeOf(group: GroupId, town: TownId) {
  const table = tableOf(group);
  if (!table) return null;
  const at = table.findIndex(row => row.town === town);
  return { rank: at, place: PLACES[at], first: at === 0, row: table[at] };
}

export interface SkaterLine {
  player: Player;
  town: TownId;
  games: number;
  goals: number;
  assists: number;
  points: number;
  penaltyMinutes: number;
}

export interface GoalieLine {
  player: Player;
  town: TownId;
  games: number;
  shots: number;
  saves: number;
  /** Saves out of shots, as hockey writes it: ".912". */
  rate: string;
}

const rate = (saves: number, shots: number) =>
  shots ? (saves / shots).toFixed(3).replace(/^0/, '') : '–';

export { rate as saveRate };

const lines = new Map<
  GroupId,
  { skaters: SkaterLine[]; goalies: GoalieLine[] }
>();

/** Every player's line for the season, in a scored group, or `null`. */
export function linesOf(group: GroupId) {
  if (!groupOf(group).scored) return null;
  const known = lines.get(group);
  if (known) return known;
  const skaters = new Map<Player, SkaterLine>();
  const goalies = new Map<Player, GoalieLine>();
  for (const town of TOWNS) {
    for (const player of rosterOf(group, town.id)) {
      if (player.position === 'G') {
        goalies.set(player, {
          player,
          town: town.id,
          games: 0,
          shots: 0,
          saves: 0,
          rate: '–',
        });
      } else {
        skaters.set(player, {
          player,
          town: town.id,
          games: 0,
          goals: 0,
          assists: 0,
          points: 0,
          penaltyMinutes: 0,
        });
      }
    }
  }
  for (const { sheet } of gamesOf(group)) {
    if (!sheet) continue;
    for (const line of skaters.values()) {
      if (line.town === sheet.home.town || line.town === sheet.away.town) {
        line.games += 1;
      }
    }
    for (const goal of sheet.goals) {
      skaters.get(goal.scorer)!.goals += 1;
      for (const helper of goal.assists) skaters.get(helper)!.assists += 1;
    }
    for (const penalty of sheet.penalties) {
      skaters.get(penalty.player)!.penaltyMinutes += penalty.minutes;
    }
    for (const [mine, theirs] of [
      [sheet.home, sheet.away],
      [sheet.away, sheet.home],
    ]) {
      const line = goalies.get(mine.goalie)!;
      const faced = theirs.shots.reduce((sum, n) => sum + n, 0);
      line.games += 1;
      line.shots += faced;
      line.saves += faced - theirs.score;
    }
  }
  for (const line of skaters.values()) line.points = line.goals + line.assists;
  for (const line of goalies.values()) line.rate = rate(line.saves, line.shots);
  const all = {
    skaters: [...skaters.values()],
    goalies: [...goalies.values()],
  };
  lines.set(group, all);
  return all;
}

/** The group's leaders: points, save rate and the fewest penalty minutes. */
export function leadersOf(group: GroupId) {
  const all = linesOf(group);
  const table = tableOf(group);
  if (!all || !table) return null;
  return {
    points: [...all.skaters]
      .sort((a, b) => b.points - a.points || b.goals - a.goals)
      .slice(0, 5),
    goalies: all.goalies
      .filter(line => line.games >= 5)
      .sort((a, b) => b.saves / b.shots - a.saves / a.shots)
      .slice(0, 5),
    fairPlay: [...table]
      .sort((a, b) => a.penaltyMinutes / a.played - b.penaltyMinutes / b.played)
      .slice(0, 5)
      .map(row => ({
        town: row.town,
        perGame: (row.penaltyMinutes / row.played).toFixed(1),
      })),
  };
}

/** A game sheet's goal, as words: "Assists: Leo K., Sam T." or "Unassisted". */
export const assistsLine = (goal: Goal) =>
  goal.assists.length
    ? `Assists: ${goal.assists.map(player => player.name).join(', ')}`
    : 'Unassisted';

export { named };

/** How many games each rink holds this weekend, across every age group. */
export function gamesAtRinks() {
  const counts = new Map<string, number>();
  for (const group of GROUPS) {
    for (const game of weekendOf(group.id)) {
      counts.set(game.rink, (counts.get(game.rink) ?? 0) + 1);
    }
  }
  return counts;
}
