import { useState, type ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Avatar,
  Cell,
  Grid,
  Link,
  SegmentedControl,
  Span,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { Leaderboard, type LeaderboardEntry } from '../blocks/leaderboard';
import { TeamMark } from '../blocks/league-kit';
import { SectionBox } from '../blocks/section-box';
import { Page } from '../composites/Page';
import { PageHead } from '../composites/PageHead';
import { SEASON } from '../data/dates';
import { TEAMS } from '../data/league';
import { playerLines, winsInARow, type PlayerLine } from '../data/season';

type Range = 'season' | 'last-four';

/** A list needs sixty frames over the season, and a share of that over four weeks. */
const ENOUGH: Record<Range, number> = { season: 60, 'last-four': 24 };

/** A line under a name. The leaderboard drops its figures on a phone, so the line gives them there. */
const withFigure = (detail: ReactNode, figure: string) => (
  <>
    {detail}
    <Span displayTablet="none"> · {figure}</Span>
  </>
);

const board = (
  lines: PlayerLine[],
  key: 'ppf' | 'inPct' | 'fours',
  write: (value: number) => string,
  unit: string
): LeaderboardEntry[] => {
  const top = [...lines].sort((a, b) => b[key] - a[key]).slice(0, 5);
  const lead = top[0]?.[key] || 1;
  return top.map(line => ({
    id: line.player.id,
    name: line.player.name,
    detail: withFigure(line.team.name, `${write(line[key])} ${unit}`),
    value: write(line[key]),
    progress: Math.round((line[key] / lead) * 100),
    avatar: (
      <Avatar
        color="primary"
        name={line.player.name}
        size="32x32"
        aria-hidden
      />
    ),
  }));
};

const linkPlayer = (entry: LeaderboardEntry, name: ReactNode) => (
  <Link as={RouterLink} to={`/players/${entry.id}`} textColor="inherit">
    {name}
  </Link>
);

/** Four leaderboards, over the season or its last four weeks, and the league's bags as a chart. */
export function Leaders() {
  const [range, setRange] = useState<Range>('season');
  const lines = playerLines(range).filter(line => line.frames >= ENOUGH[range]);
  const rolling = TEAMS.map(team => ({ team, run: winsInARow(team) }))
    .filter(row => row.run > 0)
    .sort((a, b) => b.run - a.run)
    .slice(0, 5);
  const spread = [...lines]
    .sort((a, b) => b.inPct - a.inPct)
    .slice(0, 8)
    .map(line => ({
      player: line.player.name.split(' ')[0],
      in: line.inPct,
      on: line.onPct,
      off: line.offPct,
    }));
  const boards = [
    {
      title: 'Points per frame',
      note: "From a thrower's own four bags",
      icon: 'bullseye',
      entries: board(lines, 'ppf', value => value.toFixed(1), 'a frame'),
    },
    {
      title: 'Bags in the hole',
      note: 'Share of every bag thrown',
      icon: 'circle-dot',
      entries: board(lines, 'inPct', value => `${value}%`, 'in'),
    },
    {
      title: 'Four-baggers',
      note: 'All four bags in, in one frame',
      icon: 'fire',
      entries: board(lines, 'fours', value => String(value), 'in all'),
    },
  ];
  return (
    <Page>
      <PageHead
        eyebrow={SEASON}
        title="Leaders"
        text="The league's sharpest throwers. A player needs sixty frames in a season to make a list."
        actions={
          <SegmentedControl
            color="primary"
            aria-label="Over"
            value={range}
            onChange={value => setRange(value as Range)}
          >
            <SegmentedControl.Segment value="season">
              Whole season
            </SegmentedControl.Segment>
            <SegmentedControl.Segment value="last-four">
              Last 4 weeks
            </SegmentedControl.Segment>
          </SegmentedControl>
        }
      />
      <Grid isFixed fixedCols={1} fixedColsDesktop={2} gap={5}>
        {boards.map(item => (
          <Cell key={item.title}>
            <SectionBox title={item.title} note={item.note} icon={item.icon}>
              <Leaderboard
                label={item.title}
                entries={item.entries}
                goalLabel="of the leader's mark"
                progressColor={() => 'primary'}
                renderName={linkPlayer}
              />
            </SectionBox>
          </Cell>
        ))}
        <Cell>
          <SectionBox
            title="Teams on a roll"
            note="Wins in a row, playoffs included"
            icon="arrow-trend-up"
          >
            <Leaderboard
              label="Teams on a roll"
              entries={rolling.map(({ team, run }) => ({
                id: team.id,
                name: team.name,
                detail: withFigure(team.detail, `${run} in a row`),
                value: `${run} W`,
                progress: Math.round((run / rolling[0].run) * 100),
                avatar: <TeamMark team={team} size="small" />,
              }))}
              goalLabel="of the longest run"
              progressColor={() => 'success'}
              renderName={(entry, name) => (
                <Link
                  as={RouterLink}
                  to={`/teams/${entry.id}`}
                  textColor="inherit"
                >
                  {name}
                </Link>
              )}
            />
          </SectionBox>
        </Cell>
      </Grid>
      <ChartPanel
        mt="5"
        title="Where the leaders' bags land"
        note={`The eight who hole the most, ${range === 'season' ? 'over the season' : 'over the last four weeks'}`}
        icon="chart-bar"
      >
        <BarChart
          label="In the hole, on the board and off it, by thrower"
          description="Each thrower's bags as shares of a hundred: in the hole, on the board, and off the board."
          data={spread}
          dataKey="player"
          series={[
            { name: 'in', label: 'In the hole', color: 'primary' },
            { name: 'on', label: 'On the board', color: 'info' },
            { name: 'off', label: 'Off the board', color: 'grey' },
          ]}
          type="stacked"
          unit="%"
          height={280}
        />
      </ChartPanel>
    </Page>
  );
}
