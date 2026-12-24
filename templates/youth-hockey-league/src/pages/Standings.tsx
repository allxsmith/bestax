import { Link, useParams } from 'react-router';
import {
  Button,
  Column,
  Columns,
  Container,
  Icon,
  Section,
  Span,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { PaleTag } from '../blocks/pale-tones';
import { ChartPanel } from '../blocks/chart-panel';
import { saveFile } from '../blocks/file-save';
import { Leaderboard } from '../blocks/leaderboard';
import { TeamMark } from '../blocks/league-kit';
import { SectionBox } from '../blocks/section-box';
import { Standings as Table } from '../blocks/standings';
import { Jersey } from '../composites/Jersey.tsx';
import { NoScores } from '../composites/NoScores.tsx';
import { PageHead, SectionTitle } from '../composites/PageHead.tsx';
import {
  LEAGUE,
  SEASON,
  groupOf,
  isGroup,
  teamOf,
  townOf,
  type GroupId,
} from '../data/league.ts';
import { leadersOf, tableOf, type TeamRecord } from '../data/season.ts';

const COLUMNS = [
  { key: 'gp', label: 'GP', title: 'Games played', onPhone: true },
  { key: 'w', label: 'W', title: 'Wins' },
  { key: 'l', label: 'L', title: 'Losses' },
  { key: 't', label: 'T', title: 'Ties' },
  { key: 'pts', label: 'PTS', title: 'Points', onPhone: true },
  { key: 'gf', label: 'GF', title: 'Goals for' },
  { key: 'ga', label: 'GA', title: 'Goals against' },
  { key: 'diff', label: 'DIFF', title: 'Goal difference', onPhone: true },
];

/** The table as a CSV file, a row for each team. */
function csv(group: GroupId, table: TeamRecord[]) {
  return [
    ['Place', 'Team', ...COLUMNS.map(column => column.title)],
    ...table.map((row, r) => [
      r + 1,
      teamOf(group, row.town).name,
      row.played,
      row.won,
      row.lost,
      row.tied,
      row.points,
      row.goalsFor,
      row.goalsAgainst,
      row.goalsFor - row.goalsAgainst,
    ]),
  ]
    .map(cells => cells.join(','))
    .join('\n')
    .concat('\n');
}

export function Standings() {
  const params = useParams();
  const id = isGroup(params.group) ? params.group : 'u12';
  const group = groupOf(id);
  const table = tableOf(id);
  const leaders = leadersOf(id);
  if (!table || !leaders) {
    return (
      <Section>
        <Container>
          <PageHead
            eyebrow={`${SEASON} · ${group.label}`}
            icon="ranking-star"
            title="Standings"
            text={`${group.label} plays a full schedule without a table.`}
          />
          <NoScores group={group} />
        </Container>
      </Section>
    );
  }
  const team = (town: TeamRecord['town']) => teamOf(id, town);
  return (
    <Section>
      <Container>
        <PageHead
          eyebrow={`${SEASON} · ${group.label} · after ${table[0].played} of ${LEAGUE.rounds} games`}
          icon="ranking-star"
          title="Standings"
          text="Two points for a win and one for a tie. The top four go on to the Valley Cup playoffs."
          actions={
            <Button
              onClick={() =>
                saveFile(
                  `frostmere-${id}-standings.csv`,
                  csv(id, table),
                  'text/csv'
                )
              }
            >
              <Icon name="download" />
              <span>Download CSV</span>
            </Button>
          }
        />
        <SectionBox
          icon="table-list"
          title={`${group.label} table`}
          note="Regular-season games still tied after 3-on-3 overtime stay a tie"
          flush
        >
          <Table
            label={`${group.label} standings`}
            columns={COLUMNS}
            sortedBy="pts"
            cutAfter={4}
            cutLabel="Valley Cup playoffs"
            rows={table.map((row, r) => {
              const diff = row.goalsFor - row.goalsAgainst;
              return {
                team: team(row.town),
                form: row.results.slice(-5),
                badge:
                  r === 0 ? (
                    <PaleTag color="warning">
                      <Icon name="crown" size="small" />
                      <span>1st</span>
                    </PaleTag>
                  ) : undefined,
                values: {
                  gp: row.played,
                  w: row.won,
                  l: row.lost,
                  t: row.tied,
                  pts: row.points,
                  gf: row.goalsFor,
                  ga: row.goalsAgainst,
                  diff: (
                    <Span
                      textColor={
                        diff > 0 ? 'success' : diff < 0 ? 'danger' : undefined
                      }
                      colorShade={diff ? 'on-scheme' : undefined}
                    >
                      {diff > 0 ? `+${diff}` : diff < 0 ? `−${-diff}` : 0}
                    </Span>
                  ),
                },
              };
            })}
          />
        </SectionBox>

        <Section p="0" pt="6" aria-labelledby="goals">
          <ChartPanel
            icon="chart-column"
            title={<span id="goals">Goals for and against</span>}
            note={`Each ${group.label} team's goals scored and allowed this season`}
          >
            <BarChart
              label={`${group.label}: goals for and against by team`}
              data={table.map(row => ({
                team: townOf(row.town).nick,
                for: row.goalsFor,
                against: row.goalsAgainst,
              }))}
              dataKey="team"
              series={[
                { name: 'for', label: 'Goals for', color: 'primary' },
                { name: 'against', label: 'Goals against', color: 'danger' },
              ]}
              hasLegend
              height={300}
            />
          </ChartPanel>
        </Section>

        <Section p="0" pt="6" aria-labelledby="leaders">
          <SectionTitle
            id="leaders"
            icon="medal"
            eyebrow="Rankings"
            title="Leaders and fair play"
          />
          <Columns>
            <Column>
              <SectionBox
                icon="hockey-puck"
                title="Points"
                note="Goals and assists"
                level="h3"
                flush
              >
                <Leaderboard
                  label={`${group.label} points leaders`}
                  stacked
                  entries={leaders.points.map(line => ({
                    id: `${line.town}-${line.player.number}`,
                    name: line.player.name,
                    detail: `${team(line.town).name} · ${line.points} points: ${line.goals} goals, ${line.assists} assists`,
                    value: line.points,
                    avatar: (
                      <Jersey
                        number={line.player.number}
                        tone={townOf(line.town).tone}
                      />
                    ),
                  }))}
                />
              </SectionBox>
            </Column>
            <Column>
              <SectionBox
                icon="shield-halved"
                title="Goalies"
                note="Saves out of shots, 5 games or more"
                level="h3"
                flush
              >
                <Leaderboard
                  label={`${group.label} goalies by saves out of shots`}
                  stacked
                  entries={leaders.goalies.map(line => ({
                    id: `${line.town}-${line.player.number}`,
                    name: line.player.name,
                    detail: `${team(line.town).name} · ${line.rate}, ${line.saves} saves on ${line.shots} shots`,
                    value: line.rate,
                    avatar: (
                      <Jersey
                        number={line.player.number}
                        tone={townOf(line.town).tone}
                      />
                    ),
                  }))}
                />
              </SectionBox>
            </Column>
            <Column>
              <SectionBox
                icon="handshake"
                title="Fair play"
                note="Fewest penalty minutes a game"
                level="h3"
                flush
              >
                <Leaderboard
                  label={`${group.label} teams by fewest penalty minutes a game`}
                  stacked
                  renderName={(entry, name) => (
                    <Link to={`/teams/${entry.id}`}>{name}</Link>
                  )}
                  entries={leaders.fairPlay.map(row => ({
                    id: team(row.town).id,
                    name: team(row.town).name,
                    detail: `${row.perGame} minutes a game`,
                    value: row.perGame,
                    avatar: <TeamMark team={team(row.town)} size="small" />,
                  }))}
                />
              </SectionBox>
            </Column>
          </Columns>
        </Section>
      </Container>
    </Section>
  );
}
