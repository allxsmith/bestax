import { useState } from 'react';
import {
  Block,
  Cell,
  EmptyState,
  Flex,
  Grid,
  SegmentedControl,
  Select,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import { Fixtures, type Fixture } from '../blocks/fixtures';
import { Page } from '../composites/Page';
import { PageHead } from '../composites/PageHead';
import { linkScore, toFixture } from '../composites/fixture';
import {
  PLAYOFF_NIGHT,
  QUARTERFINALS,
  SEASON,
  longDate,
  nearDay,
  weekNight,
} from '../data/dates';
import { TEAMS, VENUES, placeholderTeam, type VenueId } from '../data/league';
import {
  QUARTERFINAL_MATCHES,
  SEASON_MATCHES,
  SEMIFINALS,
} from '../data/season';

interface Day {
  id: string;
  title: string;
  date: Date;
  venue: VenueId;
  first: string;
  played: boolean;
  fixtures: Fixture[];
}

const taproom = VENUES.taproom.short;

/** Every night of the season, newest first: playoff night to come, then the nights played. */
const DAYS: Day[] = [
  {
    id: 'playoff-night',
    title: 'Playoffs',
    date: PLAYOFF_NIGHT,
    venue: 'taproom',
    first: '7:00 PM',
    played: false,
    fixtures: [
      ...SEMIFINALS.map(semi => ({
        id: semi.id,
        time: semi.time,
        label: semi.label,
        home: semi.home,
        away: semi.away,
        venue: taproom,
        venueDetail: semi.boards,
      })),
      {
        id: 'final',
        time: '8:30 PM',
        label: 'Final',
        home: placeholderTeam('Winner of semifinal 1'),
        away: placeholderTeam('Winner of semifinal 2'),
        venue: taproom,
        venueDetail: 'Boards 1 & 2',
      },
    ],
  },
  {
    id: 'quarterfinals',
    title: 'Quarterfinals',
    date: QUARTERFINALS,
    venue: 'grange',
    first: '7:00 PM',
    played: true,
    fixtures: QUARTERFINAL_MATCHES.map(toFixture),
  },
  ...Array.from({ length: 10 }, (_, k) => 10 - k).map(week => ({
    id: `week-${week}`,
    title: `Week ${week}`,
    date: weekNight(week),
    venue: 'grange' as const,
    first: '7:00 PM',
    played: true,
    fixtures: SEASON_MATCHES.filter(match => match.week === week).map(
      toFixture
    ),
  })),
];

type Show = 'all' | 'played' | 'coming';

/** The whole schedule by night, for one team or one venue, played or still to come. */
export function Schedule() {
  const [team, setTeam] = useState('');
  const [venue, setVenue] = useState('');
  const [show, setShow] = useState<Show>('all');
  const days = DAYS.filter(
    day =>
      (!venue || day.venue === venue) &&
      (show === 'all' || (show === 'played') === day.played)
  )
    .map(day => ({
      ...day,
      fixtures: day.fixtures.filter(
        fixture => !team || fixture.home.id === team || fixture.away.id === team
      ),
    }))
    .filter(day => day.fixtures.length > 0);
  return (
    <Page>
      <PageHead
        eyebrow={SEASON}
        title="Schedule"
        text="Every league night, where it is and how it went. Matches are best of three games to 21."
      />
      <Flex gap="3" flexWrap="wrap" alignItems="flex-end" mb="5">
        <Select
          aria-label="Team"
          value={team}
          onChange={event => setTeam(event.target.value)}
        >
          <option value="">All teams</option>
          {TEAMS.map(t => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Venue"
          value={venue}
          onChange={event => setVenue(event.target.value)}
        >
          <option value="">All venues</option>
          <option value="grange">{VENUES.grange.name}</option>
          <option value="taproom">{VENUES.taproom.name}</option>
        </Select>
        <SegmentedControl
          color="primary"
          aria-label="Which nights"
          value={show}
          onChange={value => setShow(value as Show)}
        >
          <SegmentedControl.Segment value="all">
            All weeks
          </SegmentedControl.Segment>
          <SegmentedControl.Segment value="played">
            Played
          </SegmentedControl.Segment>
          <SegmentedControl.Segment value="coming">
            Coming up
          </SegmentedControl.Segment>
        </SegmentedControl>
      </Flex>
      {days.length === 0 ? (
        <Block>
          <EmptyState
            icon="calendar-xmark"
            title="No league nights match"
            description="Try another team or venue, or show all weeks."
          />
        </Block>
      ) : (
        <Grid isFixed fixedCols={1} gap={5}>
          {days.map(day => (
            <Cell key={day.id}>
              <Fixtures
                title={`${day.title} · ${longDate(day.date)}`}
                tag={
                  nearDay(day.date) && (
                    <PaleTag color="danger" isRounded>
                      {nearDay(day.date)}
                    </PaleTag>
                  )
                }
                note={`${VENUES[day.venue].name} · first bags at ${day.first}`}
                fixtures={day.fixtures}
                renderScore={linkScore}
              />
            </Cell>
          ))}
        </Grid>
      )}
    </Page>
  );
}
