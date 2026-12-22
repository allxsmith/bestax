import type { ReactNode } from 'react';
import {
  Box,
  Container,
  EmptyState,
  Link,
  Section,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  LeagueProvider,
  type LeagueTeam,
  type TeamTone,
} from './blocks/league-kit';
import { Standings, type StandingsRow } from './blocks/standings';

// An invented two-player league, and an invented youth league under it.
const pair = (
  id: string,
  name: string,
  short: string,
  tone: TeamTone,
  players: string,
  wins: number,
  games: string,
  diff: number,
  form: string
): StandingsRow => ({
  team: { id, name, short, tone, detail: players },
  values: {
    w: wins,
    l: 10 - wins,
    pct: `.${wins}00`,
    games,
    diff: (
      <Span textColor={diff < 0 ? 'danger' : 'success'} colorShade="on-scheme">
        {diff > 0 ? `+${diff}` : diff}
      </Span>
    ),
  },
  form,
});

const PAIRS: StandingsRow[] = [
  pair(
    'bag-dads',
    'Bag Dads',
    'BD',
    'primary',
    'Dana Whitlock & Marcus Bell',
    8,
    '17–6',
    94,
    'WLWWW'
  ),
  pair(
    'slide-rules',
    'Slide Rules',
    'SR',
    'link',
    'Priya Natarajan & Owen Castellano',
    7,
    '15–9',
    61,
    'WWWWL'
  ),
  pair(
    'woodchucks',
    'Woodchucks',
    'WC',
    'warning',
    'Gus Hendry & Rae Kowalski',
    6,
    '14–10',
    38,
    'LWLWW'
  ),
  pair(
    'airmail-carriers',
    'Airmail Carriers',
    'AC',
    'info',
    'Tomas Reyes & Bea Lindqvist',
    5,
    '12–12',
    4,
    'WLWLW'
  ),
  pair(
    'porch-pounders',
    'Porch Pounders',
    'PP',
    'danger',
    'Lou Ferraro & Jenna Mapes',
    3,
    '8–16',
    -71,
    'WLLLL'
  ),
  pair(
    'drop-shots',
    'The Drop Shots',
    'DS',
    'success-soft',
    'Hank Oduya & Celia Brandt',
    1,
    '5–19',
    -126,
    'LLLLL'
  ),
].map((row, k) => (k < 4 ? { ...row, badge: <Tag>M{k + 1}</Tag> } : row));

const town = (
  id: string,
  name: string,
  short: string,
  tone: TeamTone,
  w: number,
  l: number,
  t: number,
  form: string
): StandingsRow => ({
  team: { id, name, short, tone } satisfies LeagueTeam,
  values: { gp: w + l + t, w, l, t, pts: w * 2 + t },
  form,
});

const TOWNS: StandingsRow[] = [
  town('herons', 'Kettle Bend Herons', 'KB', 'info', 9, 2, 1, 'WWTWW'),
  town('otters', 'Larchmere Otters', 'LO', 'success', 8, 3, 1, 'WLWWT'),
  town('lanterns', 'Pinecastle Lanterns', 'PL', 'warning', 6, 5, 1, 'LWLWT'),
  town('comets', 'Saddleford Comets', 'SC', 'danger-soft', 2, 9, 1, 'LLTLL'),
];

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box p="0" pb="2">
      <Title as="h2" textSize="6" px="5" pt="4" pb="2" mb="0">
        {title}
      </Title>
      {children}
    </Box>
  );
}

// The block on its own: a division with its playoff line, seeds and last
// results; a league of discs whose names link and whose table has ties; a
// table that carries on from fifth place; and one with no games yet.
export default function App() {
  return (
    <Section>
      <Container>
        <Panel title="Millwheel Division">
          <Standings
            label="Millwheel Division standings"
            columns={[
              { key: 'w', label: 'W', title: 'Wins', onPhone: true },
              { key: 'l', label: 'L', title: 'Losses', onPhone: true },
              { key: 'pct', label: 'Pct', title: 'Share of matches won' },
              { key: 'games', label: 'Games', title: 'Games won and lost' },
              {
                key: 'diff',
                label: '+/-',
                title: 'Points difference',
                onPhone: true,
              },
            ]}
            rows={PAIRS}
            sortedBy="w"
            cutAfter={4}
          />
        </Panel>
        <LeagueProvider
          shape="disc"
          renderTeam={(team, name) => <Link href={`#${team.id}`}>{name}</Link>}
        >
          <Panel title="Under 12">
            <Standings
              label="Under 12 standings"
              columns={[
                { key: 'gp', label: 'GP', title: 'Games played' },
                { key: 'w', label: 'W', title: 'Wins', onPhone: true },
                { key: 'l', label: 'L', title: 'Losses', onPhone: true },
                { key: 't', label: 'T', title: 'Ties', onPhone: true },
                { key: 'pts', label: 'PTS', title: 'Points', onPhone: true },
              ]}
              rows={TOWNS}
              sortedBy="pts"
              cutAfter={2}
              cutLabel="Cup line"
            />
          </Panel>
        </LeagueProvider>
        <Panel title="From fifth place">
          <Standings
            label="The rest of the division"
            columns={[{ key: 'l', label: 'L', title: 'Losses', onPhone: true }]}
            sortedBy="l"
            sortDirection="ascending"
            rows={PAIRS.slice(4).map(({ team, values }) => ({
              team,
              values,
              form: '',
            }))}
            start={5}
          />
        </Panel>
        <Panel title="Before the first night">
          <Standings
            label="Spring standings"
            columns={[{ key: 'w', label: 'W' }]}
            rows={[]}
            empty={
              <EmptyState
                size="small"
                title="No games yet"
                description="The table fills after the first league night."
              />
            }
          />
        </Panel>
      </Container>
    </Section>
  );
}
