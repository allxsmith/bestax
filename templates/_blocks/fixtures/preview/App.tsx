import {
  Column,
  Columns,
  Container,
  EmptyState,
  Icon,
  Link,
  Section,
  Span,
  Tag,
} from '@allxsmith/bestax-bulma';
import {
  LeagueProvider,
  type LeagueTeam,
  type TeamTone,
} from './blocks/league-kit';
import { Fixtures, type Fixture } from './blocks/fixtures';

// An invented two-player league, and an invented youth league under it.
const team = (
  id: string,
  name: string,
  short: string,
  tone: TeamTone
): LeagueTeam => ({ id, name, short, tone });

const PAIRS = {
  dads: team('bag-dads', 'Bag Dads', 'BD', 'primary'),
  rules: team('slide-rules', 'Slide Rules', 'SR', 'link'),
  chucks: team('woodchucks', 'Woodchucks', 'WC', 'warning'),
  airmail: team('airmail-carriers', 'Airmail Carriers', 'AC', 'info'),
  meeting: team('board-meeting', 'Board Meeting', 'BM', 'success'),
  patrol: team('hole-patrol', 'Hole Patrol', 'HP', 'dark'),
  fed: team('corn-fed', 'Corn Fed', 'CF', 'warning-soft'),
  sack: team('sack-attack', 'Sack Attack', 'SA', 'danger-soft'),
  panic: team('kernel-panic', 'Kernel Panic', 'KP', 'info-soft'),
  first: team('semifinal-1', 'Winner of semifinal 1', '?', 'primary-soft'),
  second: team('semifinal-2', 'Winner of semifinal 2', '?', 'primary-soft'),
};

const TOWNS = {
  herons: team('herons', 'Kettle Bend Herons', 'KB', 'info'),
  moose: team('moose', 'Silverpine Moose', 'SP', 'success'),
  owls: team('owls', 'Rimeford Owls', 'RF', 'warning'),
  otters: team('otters', 'Tumblewater Otters', 'TW', 'primary'),
  lynx: team('lynx', 'Birchholt Lynx', 'BH', 'link'),
  foxes: team('foxes', 'Cedar Notch Foxes', 'CN', 'danger'),
};

const TAPROOM = 'Hollis Ferry Taproom';
const GRANGE = 'Clovermead Grange Hall';

const PLAYOFFS: Fixture[] = [
  {
    id: 'sf1',
    time: '7:00 PM',
    label: 'Semifinal 1',
    home: PAIRS.dads,
    away: PAIRS.chucks,
    venue: TAPROOM,
    venueDetail: 'Boards 1 & 2',
  },
  {
    id: 'sf2',
    time: '7:00 PM',
    label: 'Semifinal 2',
    home: PAIRS.meeting,
    away: PAIRS.rules,
    venue: TAPROOM,
    venueDetail: 'Boards 3 & 4',
  },
  {
    id: 'final',
    time: '8:30 PM',
    label: 'Final',
    home: PAIRS.first,
    away: PAIRS.second,
    venue: TAPROOM,
    venueDetail: 'Boards 1 & 2',
  },
];

const played = (
  id: string,
  time: string,
  home: LeagueTeam,
  away: LeagueTeam,
  homeScore: number,
  awayScore: number
): Fixture => ({
  id,
  time,
  home,
  away,
  homeScore,
  awayScore,
  status: 'Final',
  venue: GRANGE,
  venueDetail: homeScore + awayScore === 3 ? 'Boards 3 & 4' : 'Boards 1 & 2',
});

const QUARTERS: Fixture[] = [
  played('qf1', 'QF 1', PAIRS.dads, PAIRS.sack, 2, 0),
  played('qf2', 'QF 2', PAIRS.patrol, PAIRS.chucks, 1, 2),
  played('qf3', 'QF 3', PAIRS.meeting, PAIRS.airmail, 2, 1),
  {
    ...played('qf4', 'QF 4', PAIRS.rules, PAIRS.fed, 2, 0),
    warning: 'Played Sunday, Dec 13, after a snow delay',
  },
];

const RESULTS: Fixture[] = [
  {
    id: 'g38',
    time: '10:00 AM',
    home: TOWNS.moose,
    away: TOWNS.herons,
    homeScore: 3,
    awayScore: 4,
    status: 'Final · OT',
    venue: 'Silverpine Ice Center',
    venueDetail: 'Sheet A',
  },
  {
    id: 'g39',
    time: '1:15 PM',
    home: TOWNS.owls,
    away: TOWNS.foxes,
    homeScore: 6,
    awayScore: 2,
    status: 'Final',
    venue: 'Rimeford Memorial Arena',
  },
  {
    id: 'g40',
    time: '3:00 PM',
    home: TOWNS.otters,
    away: TOWNS.lynx,
    homeScore: 2,
    awayScore: 2,
    status: 'Final · tie',
    venue: 'Silverpine Ice Center',
    venueDetail: 'Sheet B',
  },
];

const WEEKEND: Fixture[] = [
  {
    id: 'g43',
    time: '10:00 AM',
    label: 'U12',
    home: TOWNS.owls,
    away: TOWNS.herons,
    venue: 'Silverpine Ice Center',
    venueDetail: 'Sheet A · moved from Rimeford',
  },
  {
    id: 'g44',
    time: '11:30 AM',
    label: 'U12',
    home: TOWNS.lynx,
    away: TOWNS.moose,
    venue: 'Birchholt Ice Barn',
  },
  {
    id: 'g45',
    time: '9:00 AM',
    label: 'U12',
    home: TOWNS.foxes,
    away: TOWNS.otters,
    status: <Tag color="danger">Postponed</Tag>,
    venue: 'Cedar Notch Pond Rink',
    warning: 'Outdoor ice: the pond has not frozen',
  },
];

// The block on its own: a playoff night to come, a round that is played
// with a late game, a league of discs whose names, scores and rinks link, a
// stacked day beside a day with no games, and a day off.
export default function App() {
  return (
    <Section>
      <Container>
        <Fixtures
          title="Playoffs · Thursday, December 17"
          tag={
            <Tag color="warning">
              <Icon name="clock" size="small" />
              <Span>Tomorrow</Span>
            </Tag>
          }
          note={`${TAPROOM} · first bags at 7:00 PM`}
          fixtures={PLAYOFFS}
        />
        <Fixtures
          title="Quarterfinals · Monday, December 14"
          note={`${GRANGE} · 7:00 PM`}
          fixtures={QUARTERS}
          mt="5"
        />
        <LeagueProvider
          shape="disc"
          renderTeam={(club, name) => (
            <Link href={`#${club.id}`} textColor="inherit">
              {name}
            </Link>
          )}
        >
          <Fixtures
            title="Saturday, December 12"
            fixtures={RESULTS}
            renderScore={(fixture, score) => (
              <Link href={`#${fixture.id}`} textColor="current">
                {score}
              </Link>
            )}
            renderVenue={(_fixture, name) => <Link href="#rinks">{name}</Link>}
            mt="5"
          />
          <Columns mt="5">
            <Column size="half">
              <Fixtures
                title="This weekend"
                level="h3"
                fixtures={WEEKEND}
                className="preview-weekend"
                versus="at"
                stacked
              />
            </Column>
            <Column size="half">
              <Fixtures
                title="Sunday, December 20"
                level="h3"
                fixtures={[]}
                empty={
                  <EmptyState
                    size="small"
                    title="No games"
                    description="Every sheet is booked for the figure skating show."
                  />
                }
              />
              <Fixtures
                title="December 27 to 29"
                level="h3"
                tag={<Tag color="warning">Holiday Cup</Tag>}
                note="No league games. Every team plays the Holiday Cup."
                fixtures={[]}
                mt="5"
              />
            </Column>
          </Columns>
        </LeagueProvider>
      </Container>
    </Section>
  );
}
