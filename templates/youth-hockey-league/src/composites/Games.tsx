import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Fixtures, type Fixture } from '../blocks/fixtures';
import { longDay } from '../data/dates.ts';
import { groupOf, rinkOf, teamOf } from '../data/league.ts';
import { isPlayed, statusOf, type Game } from '../data/season.ts';

/** A game as the fixtures block takes one. A game with a sheet shows its score, and a played one without says only that. */
export function toFixture(game: Game, label?: ReactNode): Fixture {
  const { sheet } = game;
  return {
    id: `${game.group}/${game.id}`,
    time: game.time,
    label,
    home: teamOf(game.group, game.home),
    away: teamOf(game.group, game.away),
    homeScore: sheet?.home.score,
    awayScore: sheet?.away.score,
    status: sheet ? statusOf(sheet) : isPlayed(game) ? 'Played' : undefined,
    venue: rinkOf(game.rink).name,
    venueDetail: game.rinkDetail,
    warning: game.warning,
  };
}

/** Games grouped by the day they fall on, in the order they came. */
export function byDay(games: Game[]) {
  const days = new Map<number, Game[]>();
  for (const game of games) {
    const key = game.date.getTime();
    days.set(key, [...(days.get(key) ?? []), game]);
  }
  return [...days.values()];
}

const rinks = new Map<string, string>();

/**
 * A box of games for each day they fall on. A score links to its game
 * sheet, and a rink to its directions.
 */
export function GameDays({
  games,
  label = game => `Game ${game.number}`,
  tag,
  level,
  stacked,
}: {
  games: Game[];
  /** What goes beside each game's time: its number, or its age group. */
  label?: (game: Game) => ReactNode;
  /** A Tag after a day's title, such as "This weekend". */
  tag?: (date: Date) => ReactNode;
  level?: 'h2' | 'h3';
  stacked?: boolean;
}) {
  return byDay(games).map((day, d) => (
    <Fixtures
      key={day[0].date.getTime()}
      title={longDay(day[0].date)}
      tag={tag?.(day[0].date)}
      level={level}
      stacked={stacked}
      mt={d ? '5' : undefined}
      fixtures={day.map(game => {
        rinks.set(`${game.group}/${game.id}`, game.rink);
        return toFixture(game, label(game));
      })}
      renderScore={(fixture, score) => (
        <Link
          to={`/results/${fixture.id}`}
          aria-label={`${fixture.home.name} ${fixture.homeScore}, ${fixture.away.name} ${fixture.awayScore}: the game sheet`}
        >
          {score}
        </Link>
      )}
      renderVenue={(fixture, name) => (
        <Link to={`/rinks#${rinks.get(fixture.id)}`}>{name}</Link>
      )}
    />
  ));
}

/** "U12" for a game, for a list that mixes age groups. */
export const groupLabel = (game: Game) => groupOf(game.group).label;
