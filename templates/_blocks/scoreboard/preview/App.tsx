import {
  Container,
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
import { Scoreboard } from './blocks/scoreboard';

// An invented two-player league, and an invented youth league under it.
const team = (
  id: string,
  name: string,
  short: string,
  tone: TeamTone
): LeagueTeam => ({ id, name, short, tone });

const DADS = team('bag-dads', 'Bag Dads', 'BD', 'primary');
const RULES = team('slide-rules', 'Slide Rules', 'SR', 'link');
const CHUCKS = team('woodchucks', 'Woodchucks', 'WC', 'warning');
const MEETING = team('board-meeting', 'Board Meeting', 'BM', 'success');
const HERONS = team('herons', 'Kettle Bend Herons', 'KB', 'info');
const MOOSE = team('moose', 'Silverpine Moose', 'SP', 'success');

const status = (
  color: 'success' | 'danger' | 'warning',
  icon: string,
  words: string
) => (
  <Tag backgroundColor={color} backgroundColorShade="soft">
    <Span
      display="inline-flex"
      alignItems="center"
      gap="0.5"
      textColor={color}
      colorShade="on-scheme"
    >
      <Icon name={icon} size="small" />
      <Span>{words}</Span>
    </Span>
  </Tag>
);

// The block on its own: a match that is over, with the bags each pair
// threw; a game of discs that went to overtime, whose names link; a
// semifinal still on, which nobody has won; and one that starts tomorrow.
export default function App() {
  return (
    <Section>
      <Container>
        <Scoreboard
          title="Bag Dads against Slide Rules"
          level="h1"
          home={DADS}
          away={RULES}
          homeScore={2}
          awayScore={1}
          scoreLabel="Games"
          homeNote={
            <>
              <Tag color="danger">Red bags</Tag> 8–2
            </>
          }
          awayNote={
            <>
              <Tag color="link">Blue bags</Tag> 7–3
            </>
          }
          status={status('success', 'check', 'Final')}
          facts={[
            { icon: 'calendar', text: 'Thursday, December 10, 7:00 PM' },
            { icon: 'location-dot', text: 'Clovermead Grange Hall' },
            { icon: 'table-cells-large', text: 'Boards 3 & 4' },
            { icon: 'flag-checkered', text: 'Best of three, games to 21' },
          ]}
          label="Bag Dads against Slide Rules, game by game"
          lineHeads={['Game 1', 'Game 2', 'Game 3', 'Games']}
          lineRows={[
            { team: DADS, cells: [21, 15, 21, 2], won: true },
            { team: RULES, cells: [19, 21, 13, 1] },
          ]}
        />
        <LeagueProvider
          shape="disc"
          renderTeam={(club, name) => (
            <Link href={`#${club.id}`} textColor="inherit">
              {name}
            </Link>
          )}
        >
          <Scoreboard
            home={HERONS}
            away={MOOSE}
            homeScore={4}
            awayScore={3}
            homeNote="Visitors · 10–2–2"
            awayNote="Home · 9–3–2"
            status={status('danger', 'clock', 'Final · OT')}
            facts={[
              { icon: 'calendar', text: 'Saturday, December 12, 10:00 AM' },
              {
                icon: 'location-dot',
                text: <Link href="#rinks">Silverpine Ice Center, Sheet A</Link>,
              },
              { icon: 'hockey-puck', text: 'U12 · game 38' },
              { icon: 'stopwatch', text: 'Three 15-minute periods' },
            ]}
            label="Herons at Moose, by period"
            lineHeads={['1st', '2nd', '3rd', 'OT', 'T']}
            lineRows={[
              { team: HERONS, cells: [1, 1, 1, 1, 4], won: true },
              { team: MOOSE, cells: [0, 2, 1, 0, 3] },
            ]}
            mt="5"
          />
        </LeagueProvider>
        <Scoreboard
          className="preview-live"
          home={DADS}
          away={CHUCKS}
          homeScore={1}
          awayScore={0}
          scoreLabel="Games"
          isLive
          status={status('danger', 'circle', 'Live')}
          facts={[
            { icon: 'location-dot', text: 'Hollis Ferry Taproom' },
            { icon: 'table-cells-large', text: 'Boards 1 & 2' },
          ]}
          label="Bag Dads against Woodchucks, game by game"
          lineHeads={['Game 1', 'Game 2', 'Games']}
          lineRows={[
            { team: DADS, cells: [21, 14, 1] },
            { team: CHUCKS, cells: [16, 4, 0] },
          ]}
          mt="5"
        />
        <Scoreboard
          home={MEETING}
          away={RULES}
          homeNote="Seed G1 · 8–2"
          awayNote="Seed M2 · 7–3"
          status={status('warning', 'clock', 'Tomorrow, 7:00 PM')}
          facts={[
            { icon: 'location-dot', text: 'Hollis Ferry Taproom' },
            { icon: 'table-cells-large', text: 'Boards 3 & 4' },
          ]}
          mt="5"
        />
      </Container>
    </Section>
  );
}
