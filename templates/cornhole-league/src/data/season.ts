// The season, played out from a seed. Every match of the ten weeks and the
// quarterfinals is thrown frame by frame, so the standings, the box scores,
// each thrower's numbers and the leaderboards are all counted from the same
// frames and always agree. Who won each match is set here, and a game is
// thrown again from the next seed until it ends that way. Swap this module
// for your league's results.
import {
  MAKE_UP_DAY,
  QUARTERFINALS,
  monthDay,
  weekNight,
  weekday,
} from './dates';
import {
  DIVISIONS,
  PLAYERS,
  TEAMS,
  team$,
  type Division,
  type Player,
  type Team,
  type VenueId,
} from './league';

/** One frame: four bags from a thrower on each side, and what it left the game at. */
export interface Frame {
  n: number;
  /** The throwers, by player id. */
  red: string;
  blue: string;
  redIn: number;
  redOn: number;
  blueIn: number;
  blueOn: number;
  /** Who scored once the two sides cancel, or nobody in a wash. */
  side: 'red' | 'blue' | null;
  pts: number;
  redTotal: number;
  blueTotal: number;
}

/** A bag in the hole is 3 and one on the board is 1. */
export const bagPoints = (holes: number, boards: number) => holes * 3 + boards;

/** What a frame scores: the difference, to the side with more. */
export function scoreFrame(
  redIn: number,
  redOn: number,
  blueIn: number,
  blueOn: number
): Pick<Frame, 'side' | 'pts'> {
  const red = bagPoints(redIn, redOn);
  const blue = bagPoints(blueIn, blueOn);
  return {
    side: red > blue ? 'red' : blue > red ? 'blue' : null,
    pts: Math.abs(red - blue),
  };
}

/** A stream of numbers from a seed, the same on every machine. */
function stream(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type Pair = readonly [Player, Player];

/** A game to 21 from a seed. Partners throw from opposite ends, so they take turns by frame. */
export function playGame(
  seed: number,
  red: Pair,
  blue: Pair,
  limit = 60
): Frame[] {
  const next = stream(seed);
  const frames: Frame[] = [];
  let redTotal = 0;
  let blueTotal = 0;
  const throwFour = (player: Player) => {
    let holes = 0;
    let boards = 0;
    for (let bag = 0; bag < 4; bag++) {
      const roll = next();
      if (roll < player.holes) holes++;
      else if (roll < player.holes + player.boards) boards++;
    }
    return [holes, boards] as const;
  };
  for (let n = 1; n <= limit && redTotal < 21 && blueTotal < 21; n++) {
    const redThrower = red[(n - 1) % 2];
    const blueThrower = blue[(n - 1) % 2];
    const [redIn, redOn] = throwFour(redThrower);
    const [blueIn, blueOn] = throwFour(blueThrower);
    const { side, pts } = scoreFrame(redIn, redOn, blueIn, blueOn);
    if (side === 'red') redTotal += pts;
    if (side === 'blue') blueTotal += pts;
    frames.push({
      n,
      red: redThrower.id,
      blue: blueThrower.id,
      redIn,
      redOn,
      blueIn,
      blueOn,
      side,
      pts,
      redTotal,
      blueTotal,
    });
  }
  return frames;
}

const last = <T>(list: readonly T[]) => list[list.length - 1];

/** Who a finished game went to. */
export const gameWinner = (frames: readonly Frame[]) =>
  last(frames).redTotal > last(frames).blueTotal ? 'red' : 'blue';

/** A game thrown from `seed` on, until one comes out with the winner asked for. */
function gameWonBy(seed: number, winner: 'red' | 'blue', red: Pair, blue: Pair) {
  for (let tries = 0; ; tries++) {
    const frames = playGame(seed + tries, red, blue);
    const end = last(frames);
    const done = end.redTotal >= 21 || end.blueTotal >= 21;
    if (done && end.redTotal !== end.blueTotal && gameWinner(frames) === winner)
      return frames;
  }
}

export interface Match {
  id: string;
  stage: 'season' | 'quarterfinal';
  /** The week of the season, for a season match. */
  week?: number;
  /** What the match is called beside its time: "Week 10", "Quarterfinal 1". */
  label: string;
  date: Date;
  time: string;
  venue: VenueId;
  boards: string;
  /** The home team throws the red bags. */
  home: Team;
  away: Team;
  games: Frame[][];
  homeGames: number;
  awayGames: number;
  /** Something that happened to it, such as a snow delay. */
  note?: string;
}

// A week's pairings by place in a division, home first, for the season's
// second half. The first half plays the same pairings the other way round.
const ROUNDS: [number, number][][] = [
  [
    [0, 4],
    [1, 3],
    [2, 5],
  ],
  [
    [0, 2],
    [1, 5],
    [3, 4],
  ],
  [
    [0, 3],
    [1, 2],
    [4, 5],
  ],
  [
    [0, 5],
    [1, 4],
    [2, 3],
  ],
  [
    [0, 1],
    [2, 4],
    [3, 5],
  ],
];

// Each division's teams in the places the pairings name.
const PLACES: Record<Division, string[]> = {
  Millwheel: [
    'bag-dads',
    'slide-rules',
    'woodchucks',
    'airmail-carriers',
    'porch-pounders',
    'drop-shots',
  ],
  Grange: [
    'board-meeting',
    'kernel-panic',
    'hole-patrol',
    'sack-attack',
    'lucky-kernels',
    'corn-fed',
  ],
};

// The stronger team wins, by its place in TEAMS, but for these: the winner,
// the loser, and which half of the season it happened in.
const UPSETS: [string, string, 1 | 2][] = [
  ['slide-rules', 'bag-dads', 1],
  ['porch-pounders', 'bag-dads', 2],
  ['woodchucks', 'slide-rules', 1],
  ['airmail-carriers', 'slide-rules', 1],
  ['airmail-carriers', 'woodchucks', 1],
  ['drop-shots', 'airmail-carriers', 1],
  ['hole-patrol', 'board-meeting', 1],
  ['kernel-panic', 'board-meeting', 1],
  ['corn-fed', 'hole-patrol', 1],
  ['lucky-kernels', 'hole-patrol', 1],
  ['sack-attack', 'corn-fed', 2],
  ['kernel-panic', 'sack-attack', 1],
];

// The games of the matches the site talks about, as the home team's wins
// and losses. Every other match takes two or three games from its number.
const GAMES: Record<string, string> = {
  'week-6-bag-dads-porch-pounders': 'WLL',
  'week-7-bag-dads-woodchucks': 'WW',
  'week-8-bag-dads-airmail-carriers': 'LWW',
  'week-9-bag-dads-drop-shots': 'WW',
  'week-10-bag-dads-slide-rules': 'WLW',
  'week-10-woodchucks-porch-pounders': 'WW',
  'week-10-airmail-carriers-drop-shots': 'WW',
  'week-10-board-meeting-kernel-panic': 'WW',
  'week-10-hole-patrol-lucky-kernels': 'LWW',
  'week-10-sack-attack-corn-fed': 'WLW',
};

const rank = (team: Team) => TEAMS.indexOf(team);

function gamesFor(id: string, homeWins: boolean, number: number) {
  if (GAMES[id]) return GAMES[id];
  const winner = homeWins ? 'W' : 'L';
  const loser = homeWins ? 'L' : 'W';
  if (number % 3 !== 0) return winner + winner;
  return number % 2 === 0 ? winner + loser + winner : loser + winner + winner;
}

let played = 0;

function play(
  base: Omit<Match, 'games' | 'homeGames' | 'awayGames'>,
  homeWins: boolean,
  letters?: string
): Match {
  const number = played++;
  const results = letters ?? gamesFor(base.id, homeWins, number);
  const games = [...results].map((letter, g) =>
    gameWonBy(
      number * 7919 + g * 104729 + 12345,
      letter === 'W' ? 'red' : 'blue',
      base.home.players,
      base.away.players
    )
  );
  return {
    ...base,
    games,
    homeGames: [...results].filter(letter => letter === 'W').length,
    awayGames: [...results].filter(letter => letter === 'L').length,
  };
}

// Six matches a night on the Grange Hall's eight boards: four at seven, two after.
const SLOTS = [
  ['7:00 PM', 'Boards 1 & 2'],
  ['7:00 PM', 'Boards 3 & 4'],
  ['7:00 PM', 'Boards 5 & 6'],
  ['7:00 PM', 'Boards 7 & 8'],
  ['7:45 PM', 'Boards 1 & 2'],
  ['7:45 PM', 'Boards 3 & 4'],
];

function playSeason(): Match[] {
  const matches: Match[] = [];
  for (let week = 1; week <= 10; week++) {
    const half = week <= 5 ? 1 : 2;
    const round = ROUNDS[(week - 1) % 5];
    const pairs = [0, 1, 2].flatMap(k =>
      DIVISIONS.map(division => {
        const [a, b] = round[k].map(place => team$(PLACES[division][place]));
        return half === 2 ? [a, b] : [b, a];
      })
    );
    pairs.forEach(([home, away], slot) => {
      const upset = UPSETS.find(
        ([winner, loser, when]) =>
          when === half &&
          [winner, loser].includes(home.id) &&
          [winner, loser].includes(away.id)
      );
      const homeWins = upset
        ? upset[0] === home.id
        : rank(home) < rank(away);
      const id = `week-${week}-${home.id}-${away.id}`;
      const snowed = id === 'week-10-board-meeting-kernel-panic';
      matches.push(
        play(
          {
            id,
            stage: 'season',
            week,
            label: `Week ${week}`,
            date: weekNight(week),
            time: SLOTS[slot][0],
            boards: SLOTS[slot][1],
            venue: 'grange',
            home,
            away,
            note: snowed
              ? `Played ${weekday(MAKE_UP_DAY)}, ${monthDay(MAKE_UP_DAY)}, after a snow delay`
              : undefined,
          },
          homeWins
        )
      );
    });
  }
  return matches;
}

export const SEASON_MATCHES = playSeason();

/** A team's or a thrower's numbers over some matches. */
export interface TeamLine {
  team: Team;
  w: number;
  l: number;
  gw: number;
  gl: number;
  pf: number;
  pa: number;
  diff: number;
  fours: number;
  /** Results, oldest first, as letters. */
  results: string;
}

const won = (match: Match, team: Team) =>
  (match.home === team) === match.homeGames > match.awayGames;

function teamLine(team: Team, matches: Match[]): TeamLine {
  const line: TeamLine = {
    team,
    w: 0,
    l: 0,
    gw: 0,
    gl: 0,
    pf: 0,
    pa: 0,
    diff: 0,
    fours: 0,
    results: '',
  };
  for (const match of matches) {
    if (match.home !== team && match.away !== team) continue;
    const home = match.home === team;
    const win = won(match, team);
    line.w += win ? 1 : 0;
    line.l += win ? 0 : 1;
    line.results += win ? 'W' : 'L';
    line.gw += home ? match.homeGames : match.awayGames;
    line.gl += home ? match.awayGames : match.homeGames;
    for (const game of match.games) {
      const end = last(game);
      line.pf += home ? end.redTotal : end.blueTotal;
      line.pa += home ? end.blueTotal : end.redTotal;
      line.fours += game.filter(f => (home ? f.redIn : f.blueIn) === 4).length;
    }
  }
  line.diff = line.pf - line.pa;
  return line;
}

/** How a run of results ends: "W4", "L1". */
export const streak = (results: string) => {
  const letter = results[results.length - 1] ?? 'W';
  let run = 0;
  for (let k = results.length - 1; k >= 0 && results[k] === letter; k--) run++;
  return `${letter}${run}`;
};

/** A division's table: most wins first, then the better points difference. */
export const standings = (division: Division): TeamLine[] =>
  TEAMS.filter(team => team.division === division)
    .map(team => teamLine(team, SEASON_MATCHES))
    .sort((a, b) => b.w - a.w || b.diff - a.diff);

export const TABLES: Record<Division, TeamLine[]> = {
  Millwheel: standings('Millwheel'),
  Grange: standings('Grange'),
};

/** A team's seed, such as "M1", or nothing below the playoff line. */
export const seedOf = (team: Team) => {
  const place = TABLES[team.division].findIndex(line => line.team === team);
  return place < 4 ? `${team.division[0]}${place + 1}` : undefined;
};

export const lineOf = (team: Team) => {
  const line = TABLES[team.division].find(row => row.team === team);
  if (!line) throw new Error(`No line for ${team.id}`);
  return line;
};

const seeded = (division: Division, place: number) =>
  TABLES[division][place - 1].team;

// The quarterfinals, the higher seed at home: who met, and the games.
const QUARTERS: [Team, Team, string][] = [
  [seeded('Millwheel', 1), seeded('Grange', 4), 'WW'],
  [seeded('Grange', 2), seeded('Millwheel', 3), 'WLL'],
  [seeded('Grange', 1), seeded('Millwheel', 4), 'WLW'],
  [seeded('Millwheel', 2), seeded('Grange', 3), 'WW'],
];

export const QUARTERFINAL_MATCHES: Match[] = QUARTERS.map(
  ([home, away, letters], k) =>
    play(
      {
        id: `quarterfinal-${home.id}-${away.id}`,
        stage: 'quarterfinal',
        label: `Quarterfinal ${k + 1}`,
        date: QUARTERFINALS,
        time: '7:00 PM',
        boards: SLOTS[k][1],
        venue: 'grange',
        home,
        away,
      },
      true,
      letters
    )
);

export const MATCHES = [...SEASON_MATCHES, ...QUARTERFINAL_MATCHES];

export const matchById = (id: string) => MATCHES.find(m => m.id === id);

export const matchWinner = (match: Match) =>
  match.homeGames > match.awayGames ? match.home : match.away;

/** The semifinals, from the quarterfinals' winners. */
export const SEMIFINALS = [
  {
    id: 'semifinal-1',
    label: 'Semifinal 1',
    time: '7:00 PM',
    boards: 'Boards 1 & 2',
    home: matchWinner(QUARTERFINAL_MATCHES[0]),
    away: matchWinner(QUARTERFINAL_MATCHES[1]),
  },
  {
    id: 'semifinal-2',
    label: 'Semifinal 2',
    time: '7:00 PM',
    boards: 'Boards 3 & 4',
    home: matchWinner(QUARTERFINAL_MATCHES[2]),
    away: matchWinner(QUARTERFINAL_MATCHES[3]),
  },
];

/** A game's score, the home team first: "21–19". */
export const gameScore = (game: readonly Frame[]) =>
  `${last(game).redTotal}–${last(game).blueTotal}`;

/** A match's games, from one team's side: "21–19 · 15–21 · 21–13". */
export const gameScores = (match: Match, team: Team = match.home) =>
  match.games
    .map(game =>
      match.home === team
        ? gameScore(game)
        : `${last(game).blueTotal}–${last(game).redTotal}`
    )
    .join(' · ');

/** A team's matches, newest first, playoffs included. */
export const matchesOf = (team: Team) =>
  MATCHES.filter(m => m.home === team || m.away === team).reverse();

export const didWin = won;

/** A team's points difference in each week of the season. */
export const weeklyDiff = (team: Team) =>
  SEASON_MATCHES.filter(m => m.home === team || m.away === team).map(m => {
    const line = teamLine(team, [m]);
    return { week: `W${m.week}`, diff: line.diff };
  });

/** A team's wins in a row right now, playoffs included. */
export const winsInARow = (team: Team) => {
  const results = teamLine(team, MATCHES).results;
  const run = streak(results);
  return run.startsWith('W') ? Number(run.slice(1)) : 0;
};

/** A thrower's numbers over some frames. */
export interface PlayerLine {
  player: Player;
  team: Team;
  frames: number;
  holes: number;
  boards: number;
  fours: number;
  /** Points a frame from their own four bags, before the two sides cancel. */
  ppf: number;
  /** Shares of every bag thrown, in percent. */
  inPct: number;
  onPct: number;
  offPct: number;
  /** The share of their team's matches won, in percent. */
  winPct: number;
}

function playerLine(player: Player, matches: Match[]): PlayerLine {
  const team = team$(player.team);
  let frames = 0;
  let holes = 0;
  let boards = 0;
  let fours = 0;
  let wins = 0;
  let count = 0;
  for (const match of matches) {
    if (match.home !== team && match.away !== team) continue;
    const red = match.home === team;
    count++;
    if (won(match, team)) wins++;
    for (const frame of match.games.flat()) {
      if ((red ? frame.red : frame.blue) !== player.id) continue;
      frames++;
      holes += red ? frame.redIn : frame.blueIn;
      boards += red ? frame.redOn : frame.blueOn;
      if ((red ? frame.redIn : frame.blueIn) === 4) fours++;
    }
  }
  const bags = frames * 4 || 1;
  const inPct = Math.round((holes / bags) * 100);
  const onPct = Math.round((boards / bags) * 100);
  return {
    player,
    team,
    frames,
    holes,
    boards,
    fours,
    ppf: frames ? bagPoints(holes, boards) / frames : 0,
    inPct,
    onPct,
    offPct: 100 - inPct - onPct,
    winPct: count ? Math.round((wins / count) * 100) : 0,
  };
}

const inWeeks = (from: number, to: number) =>
  SEASON_MATCHES.filter(m => m.week! >= from && m.week! <= to);

/** Every thrower's season, or their last four weeks. */
export const playerLines = (range: 'season' | 'last-four' = 'season') =>
  PLAYERS.map(player =>
    playerLine(player, range === 'season' ? SEASON_MATCHES : inWeeks(7, 10))
  );

export const PLAYER_LINES = playerLines();

export const playerLineOf = (player: Player) => {
  const line = PLAYER_LINES.find(row => row.player === player);
  if (!line) throw new Error(`No line for ${player.id}`);
  return line;
};

/** A thrower's line over part of the season, such as its first half. */
export const playerLineIn = (player: Player, from: number, to: number) =>
  playerLine(player, inWeeks(from, to));

const round1 = (value: number) => Math.round(value * 10) / 10;

/** The league's points a frame in each week, over every thrower. */
const LEAGUE_WEEKS = Array.from({ length: 10 }, (_, k) => {
  const lines = PLAYERS.map(p => playerLine(p, inWeeks(k + 1, k + 1)));
  const frames = lines.reduce((sum, line) => sum + line.frames, 0);
  const points = lines.reduce(
    (sum, line) => sum + bagPoints(line.holes, line.boards),
    0
  );
  return round1(points / frames);
});

/** A thrower's points a frame in each week, beside the league's. */
export const weeklyPpf = (player: Player) =>
  LEAGUE_WEEKS.map((league, k) => {
    const line = playerLine(player, inWeeks(k + 1, k + 1));
    return {
      week: `W${k + 1}`,
      ppf: round1(line.ppf),
      league,
      fours: line.fours,
    };
  });

/** The season in a few figures, for the home page's band. */
export const TOTALS = {
  frames: SEASON_MATCHES.reduce(
    (sum, m) => sum + m.games.reduce((frames, g) => frames + g.length, 0),
    0
  ),
  fours: PLAYER_LINES.reduce((sum, line) => sum + line.fours, 0),
};

/** A thrower's totals in one match: frames, bags in and on, four-baggers and points a frame. */
export function matchLine(match: Match, player: Player) {
  return playerLine(player, [match]);
}
