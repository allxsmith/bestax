import { Link as RouterLink, useParams } from 'react-router';
import {
  Avatar,
  Block,
  Button,
  Cell,
  EmptyState,
  Flex,
  Grid,
  Link,
  Paragraph,
  Span,
  Tag,
  Icon,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { KpiTile } from '../blocks/kpi-tile';
import { TeamName } from '../blocks/league-kit';
import { SectionBox } from '../blocks/section-box';
import { TeamHeader } from '../blocks/team-header';
import { Page } from '../composites/Page';
import { Crumbs } from '../composites/PageHead';
import { PlayerLink, TeamTags } from '../composites/People';
import { PLAYOFF_NIGHT, evening } from '../data/dates';
import { VENUES, teamById } from '../data/league';
import {
  SEMIFINALS,
  didWin,
  gameScores,
  lineOf,
  matchesOf,
  playerLineOf,
  seedOf,
  streak,
  weeklyDiff,
  TABLES,
} from '../data/season';

/** A team's page: its header and next match, the season in four figures, its two throwers, its points difference by week and its results. */
export function Team() {
  const { teamId = '' } = useParams();
  const team = teamById(teamId);
  if (!team) {
    return (
      <Page>
        <EmptyState
          icon="people-group"
          title="We can't find that team"
          description="Every team in the league is on the teams page."
        >
          <Button as={RouterLink} to="/teams" color="primary">
            See the teams
          </Button>
        </EmptyState>
      </Page>
    );
  }
  const line = lineOf(team);
  const run = streak(line.results);
  const semi = SEMIFINALS.find(s => s.home === team || s.away === team);
  const mostFours = Math.max(
    ...Object.values(TABLES).flatMap(table => table.map(row => row.fours))
  );
  const games = line.gw + line.gl;
  const results = matchesOf(team).slice(0, 6);
  return (
    <>
      <TeamHeader
        team={team}
        crumbs={
          <Crumbs
            crumbs={[{ label: 'Teams', to: '/teams' }, { label: team.name }]}
          />
        }
        tags={
          <>
            <TeamTags team={team} />
            {seedOf(team)?.endsWith('1') && (
              <Tag isRounded color="warning" isLight>
                <Icon name="trophy" size="small" />
                <span>Division winner</span>
              </Tag>
            )}
          </>
        }
        next={
          semi && {
            label: 'Next up',
            lead: 'Semifinal vs',
            opponent: semi.home === team ? semi.away : semi.home,
            when: `${evening(PLAYOFF_NIGHT)}, ${semi.time}`,
            venue: `${VENUES.taproom.name}, ${semi.boards.toLowerCase()}`,
          }
        }
      >
        {team.about}
      </TeamHeader>
      <Page>
        <Grid isFixed fixedCols={2} fixedColsDesktop={4} gap={5} mb="5">
          <Cell>
            <KpiTile
              label="Record"
              value={`${line.w}–${line.l}`}
              description={
                run.startsWith('W')
                  ? `${run.slice(1)} straight ${run === 'W1' ? 'win' : 'wins'}`
                  : `${run.slice(1)} straight ${run === 'L1' ? 'loss' : 'losses'}`
              }
              icon="trophy"
              color="success"
            />
          </Cell>
          <Cell>
            <KpiTile
              label="Games"
              value={`${line.gw}–${line.gl}`}
              description={`${Math.round((line.gw / games) * 100)}% won`}
              icon="circle-half-stroke"
              color="primary"
            />
          </Cell>
          <Cell>
            <KpiTile
              label="Points +/-"
              value={line.diff > 0 ? `+${line.diff}` : `−${-line.diff}`}
              description={`${line.pf} for, ${line.pa} against`}
              icon="plus-minus"
              color="info"
            />
          </Cell>
          <Cell>
            <KpiTile
              label="Four-baggers"
              value={line.fours}
              description={
                line.fours === mostFours
                  ? 'most in the league'
                  : 'all four bags in the hole'
              }
              icon="fire"
              color="danger"
            />
          </Cell>
        </Grid>
        <Grid isFixed fixedCols={1} fixedColsDesktop={2} gap={5}>
          <Cell>
            <Grid isFixed fixedCols={1} gap={5}>
              <Cell>
                <SectionBox title="Players" icon="user-group">
                  <Flex flexDirection="column" gap="4">
                    {team.players.map(player => {
                      const stats = playerLineOf(player);
                      return (
                        <Flex
                          key={player.id}
                          alignItems="center"
                          justifyContent="space-between"
                          gap="3"
                        >
                          <Flex alignItems="center" gap="3">
                            <Avatar
                              color="primary"
                              name={player.name}
                              size={48}
                              aria-hidden
                            />
                            <Block mb="0">
                              <PlayerLink player={player} />
                              <Paragraph textSize="7" textColor="grey">
                                {stats.frames} frames · {stats.inPct}% in ·{' '}
                                {stats.fours} four-baggers
                              </Paragraph>
                            </Block>
                          </Flex>
                          <Block mb="0" textAlign="right">
                            <Span
                              display="block"
                              textSize="4"
                              textWeight="bold"
                            >
                              {stats.ppf.toFixed(1)}
                            </Span>
                            <Span display="block" textSize="7" textColor="grey">
                              per frame
                            </Span>
                          </Block>
                        </Flex>
                      );
                    })}
                  </Flex>
                </SectionBox>
              </Cell>
              <Cell>
                <ChartPanel
                  title="Points difference by week"
                  note="Points scored less points against in each week's match"
                  icon="chart-column"
                >
                  <BarChart
                    label={`${team.name}: points difference by week`}
                    description="Above the line the team outscored its opponent that week, below it the other way round."
                    data={weeklyDiff(team)}
                    dataKey="week"
                    series={[{ name: 'diff', label: 'Points difference' }]}
                    height={220}
                    hasLegend={false}
                  />
                </ChartPanel>
              </Cell>
            </Grid>
          </Cell>
          <Cell>
            <SectionBox
              title="Results"
              note="Newest first"
              icon="list-check"
              actions={
                <Link
                  as={RouterLink}
                  to="/schedule"
                  textSize="7"
                  textColor="primary"
                  colorShade="on-scheme"
                >
                  Full schedule
                </Link>
              }
            >
              <Flex flexDirection="column" gap="4">
                {results.map(match => {
                  const win = didWin(match, team);
                  const home = match.home === team;
                  const mine = home ? match.homeGames : match.awayGames;
                  const theirs = home ? match.awayGames : match.homeGames;
                  return (
                    <Flex
                      key={match.id}
                      alignItems="center"
                      justifyContent="space-between"
                      gap="3"
                      flexWrap="wrap"
                    >
                      <Flex alignItems="center" gap="3">
                        <Tag isRounded>
                          {match.week ? `Wk ${match.week}` : 'QF'}
                        </Tag>
                        <TeamName
                          team={home ? match.away : match.home}
                          size="small"
                        />
                      </Flex>
                      <Flex alignItems="center" gap="3">
                        <Span
                          textSize="7"
                          textColor="grey"
                          displayMobile="none"
                        >
                          {gameScores(match, team)}
                        </Span>
                        <Link
                          as={RouterLink}
                          to={`/schedule/${match.id}`}
                          aria-label={`${win ? 'Won' : 'Lost'} ${mine}–${theirs}: box score`}
                        >
                          <Tag color={win ? 'success' : 'danger'} isLight>
                            {win ? 'W' : 'L'} {mine}–{theirs}
                          </Tag>
                        </Link>
                      </Flex>
                    </Flex>
                  );
                })}
              </Flex>
            </SectionBox>
          </Cell>
        </Grid>
      </Page>
    </>
  );
}
