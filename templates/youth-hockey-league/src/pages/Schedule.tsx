import { useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  Button,
  Container,
  EmptyState,
  Icon,
  Section,
  Select,
  Tag,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import { saveFile } from '../blocks/file-save';
import { Fixtures } from '../blocks/fixtures';
import { GameDays } from '../composites/Games.tsx';
import { ClosureNotice } from '../composites/Notice.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import { HOLIDAY_CUP } from '../data/content.ts';
import { day, longDay } from '../data/dates.ts';
import {
  LEAGUE,
  RINKS,
  SEASON,
  TOWNS,
  groupOf,
  isGroup,
  rinkOf,
  teamOf,
} from '../data/league.ts';
import { upcomingOf, type Game } from '../data/season.ts';

/** A game's start as a calendar file writes it, in the reader's own time. */
function stamp(game: Game, minutes = 0) {
  const [, hour, minute, half] = /(\d+):(\d+) (AM|PM)/.exec(game.time)!;
  const start = new Date(game.date);
  start.setHours(
    (Number(hour) % 12) + (half === 'PM' ? 12 : 0),
    Number(minute) + minutes
  );
  const two = (n: number) => String(n).padStart(2, '0');
  return `${start.getFullYear()}${two(start.getMonth() + 1)}${two(start.getDate())}T${two(start.getHours())}${two(start.getMinutes())}00`;
}

/** Words as a calendar file holds them, with what would end or split them escaped. */
const text = (words: string) =>
  words.replace(/[\\;,]/g, mark => `\\${mark}`).replace(/\r?\n/g, '\\n');

/** The games as an iCalendar file, an event for each. */
function calendar(games: Game[]) {
  // When the file is made, in UTC, where a game's own times are the reader's.
  const made = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Frostmere Valley Youth Hockey League//Schedule//EN',
    ...games.flatMap(game => [
      'BEGIN:VEVENT',
      `UID:${game.group}-${game.id}@frostmere.example`,
      `DTSTAMP:${made}`,
      `DTSTART:${stamp(game)}`,
      `DTEND:${stamp(game, 75)}`,
      `SUMMARY:${text(`${groupOf(game.group).label}: ${teamOf(game.group, game.away).name} at ${teamOf(game.group, game.home).name}`)}`,
      `LOCATION:${text(`${rinkOf(game.rink).name}, ${rinkOf(game.rink).address}`)}`,
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function Schedule() {
  const params = useParams();
  const id = isGroup(params.group) ? params.group : 'u12';
  const group = groupOf(id);
  const [team, setTeam] = useState('');
  const [rink, setRink] = useState('');
  const games = upcomingOf(id).filter(
    game =>
      (!team || game.home === team || game.away === team) &&
      (!rink || game.rink === rink)
  );
  const weekend = games.filter(game => game.round === LEAGUE.round);
  const later = games.filter(game => game.round > LEAGUE.round);
  const thisWeekend = (date: Date) =>
    date.getTime() === day(0).getTime() && (
      <Tag color="warning">This weekend</Tag>
    );
  return (
    <Section>
      <Container>
        <PageHead
          eyebrow={`${SEASON} · ${group.label}`}
          icon="calendar-days"
          title="Schedule"
          text={`Every ${group.label} game still to play, with its rink. Tap a rink for directions.`}
          actions={
            <>
              <Select
                aria-label="Team"
                value={team}
                onChange={event => setTeam(event.target.value)}
              >
                <option value="">All teams</option>
                {TOWNS.map(town => (
                  <option key={town.id} value={town.id}>
                    {town.name} {town.nick}
                  </option>
                ))}
              </Select>
              <Select
                aria-label="Rink"
                value={rink}
                onChange={event => setRink(event.target.value)}
              >
                <option value="">All rinks</option>
                {RINKS.map(one => (
                  <option key={one.id} value={one.id}>
                    {one.name}
                  </option>
                ))}
              </Select>
              <Button
                disabled={games.length === 0}
                onClick={() =>
                  saveFile(
                    `frostmere-${id}-schedule.ics`,
                    calendar(games),
                    'text/calendar'
                  )
                }
              >
                <Icon name="calendar-plus" />
                <span>Add to calendar</span>
              </Button>
            </>
          }
        />
        <ClosureNotice dated />
        {games.length === 0 && (
          <EmptyState
            icon={<Icon name="calendar-xmark" />}
            title="No games match"
            description="No game left this season has that team at that rink."
          >
            <Button
              onClick={() => {
                setTeam('');
                setRink('');
              }}
            >
              Show every game
            </Button>
          </EmptyState>
        )}
        <GameDays games={weekend} tag={thisWeekend} />
        {later.length > 0 && (
          <Fixtures
            mt="5"
            title={`${longDay(HOLIDAY_CUP.first)} to ${longDay(HOLIDAY_CUP.last)}`}
            tag={
              <PaleTag color="warning">
                <Icon name="trophy" size="small" />
                <span>Holiday Cup</span>
              </PaleTag>
            }
            note={
              <>
                No league games.{' '}
                <Link to={`/tournaments/${HOLIDAY_CUP.id}`}>
                  Every {group.label} team plays the Holiday Cup
                </Link>{' '}
                at Silverpine.
              </>
            }
            fixtures={[]}
          />
        )}
        {later.length > 0 && (
          // The same top margin a day takes after another.
          <Section p="0" pt="5">
            <GameDays games={later} />
          </Section>
        )}
      </Container>
    </Section>
  );
}
