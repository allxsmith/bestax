import { Link as RouterLink, useParams } from 'react-router';
import {
  Avatar,
  Block,
  Button,
  Cell,
  EmptyState,
  Flex,
  Grid,
  Icon,
  Notification,
  Select,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { LineChart, PieChart } from '@allxsmith/bestax-charts';
import { useState } from 'react';
import { ChartPanel } from '../blocks/chart-panel';
import { KpiTile } from '../blocks/kpi-tile';
import { TeamName } from '../blocks/league-kit';
import { Page } from '../composites/Page';
import { Crumbs } from '../composites/PageHead';
import { LEAGUE, PLAYERS, playerById } from '../data/league';
import {
  PLAYER_LINES,
  playerLineIn,
  playerLineOf,
  weeklyPpf,
} from '../data/season';

const signed = (value: number, digits = 0) =>
  `${value >= 0 ? '+' : '−'}${Math.abs(value).toFixed(digits)}`;

/** A thrower's page: four figures, points per frame by week against the league's or another thrower's, and where the bags land. */
export function Player() {
  const { playerId = '' } = useParams();
  const player = playerById(playerId);
  const [against, setAgainst] = useState('');
  if (!player) {
    return (
      <Page>
        <EmptyState
          icon="user"
          title="We can't find that player"
          description="Every thrower in the league is on the players page."
          actions={
            <Button as={RouterLink} to="/players" color="primary">
              See the players
            </Button>
          }
        />
      </Page>
    );
  }
  const line = playerLineOf(player);
  const first = player.name.split(' ')[0];
  const firstHalf = playerLineIn(player, 1, 5);
  const secondHalf = playerLineIn(player, 6, 10);
  const weeks = weeklyPpf(player);
  const best = weeks.reduce((a, b) => (b.ppf > a.ppf ? b : a));
  const other = playerById(against);
  const otherWeeks = other ? weeklyPpf(other) : [];
  const mostFours = Math.max(...PLAYER_LINES.map(row => row.fours));
  const bags = line.frames * 4;
  const off = bags - line.holes - line.boards;
  const matches = Math.round(line.winPct / 10);
  return (
    <Page>
      <Crumbs
        crumbs={[{ label: 'Players', to: '/players' }, { label: player.name }]}
      />
      <Flex
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap="4"
        mb="5"
      >
        <Flex alignItems="center" gap="4">
          <Avatar name={player.name} size={96} aria-hidden />
          <Block mb="0">
            <Title as="h1" textSize="2" textSizeMobile="3" mb="2">
              {player.name}
            </Title>
            <TeamName team={line.team} isStrong />
            <Tags mt="3">
              <Tag isRounded>{line.team.division} Division</Tag>
              <Tag isRounded>
                <Icon name="calendar-check" size="small" />
                <span>
                  Throwing here since{' '}
                  {LEAGUE.since + (PLAYERS.indexOf(player) % 5)}
                </span>
              </Tag>
            </Tags>
          </Block>
        </Flex>
        <Select
          label="Compare with"
          iconLeftName="code-compare"
          value={against}
          onChange={event => setAgainst(event.target.value)}
        >
          <option value="">The league's average</option>
          {PLAYERS.filter(p => p !== player).map(p => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </Flex>

      <Grid isFixed fixedCols={2} fixedColsDesktop={4} gap={5} mb="5">
        <Cell>
          <KpiTile
            label="Points per frame"
            value={line.ppf.toFixed(1)}
            description={`${signed(secondHalf.ppf - firstHalf.ppf, 1)} since the first five weeks`}
            icon="bullseye"
            color="primary"
          />
        </Cell>
        <Cell>
          <KpiTile
            label="Bags in the hole"
            value={`${line.inPct}%`}
            description={`${signed(secondHalf.inPct - firstHalf.inPct)} points since the first five weeks`}
            icon="circle-dot"
            color="success"
          />
        </Cell>
        <Cell>
          <KpiTile
            label="Four-baggers"
            value={line.fours}
            description={
              line.fours === mostFours
                ? 'most in the league'
                : 'all four bags in, in one frame'
            }
            icon="fire"
            color="danger"
          />
        </Cell>
        <Cell>
          <KpiTile
            label="Matches won"
            value={`${line.winPct}%`}
            description={`${matches} of 10 played`}
            icon="trophy"
            color="warning"
          />
        </Cell>
      </Grid>

      <Grid isFixed fixedCols={1} fixedColsDesktop={2} gap={5}>
        <Cell>
          <ChartPanel
            title="Points per frame, week by week"
            note={`${first} against ${other ? other.name : "the league's average"}`}
            icon="chart-line"
          >
            <LineChart
              label={`${player.name}: points per frame by week`}
              description={`${first}'s points per frame in each of the ten weeks, beside ${other ? `${other.name}'s` : 'the average over every thrower in the league'}.`}
              data={weeks.map((week, k) => ({
                week: week.week,
                ppf: week.ppf,
                other: other ? otherWeeks[k].ppf : week.league,
              }))}
              dataKey="week"
              series={[
                { name: 'ppf', label: first, color: 'primary' },
                {
                  name: 'other',
                  label: other ? other.name : 'League average',
                  color: 'grey',
                  strokeDasharray: '6 4',
                },
              ]}
              hasDots
              yAxisProps={{ domain: [0, 12], ticks: [0, 3, 6, 9, 12] }}
              height={280}
              showTable
            />
          </ChartPanel>
          <Notification mt="5" mb="0" isLight color="warning">
            <Flex gap="3" alignItems="center">
              <Icon name="star" />
              <span>
                Best night: week {best.week.slice(1)}, {best.ppf.toFixed(1)} a
                frame
                {best.fours > 0 &&
                  ` with ${best.fours === 1 ? 'a four-bagger' : `${best.fours} four-baggers`}`}
                .
              </span>
            </Flex>
          </Notification>
        </Cell>
        <Cell>
          <ChartPanel
            title="Where the bags land"
            note={`${bags.toLocaleString('en-US')} bags this season`}
            icon="chart-pie"
          >
            <PieChart
              label={`${player.name}: where the bags land`}
              description="The share of every bag thrown this season that went in the hole, stayed on the board, or missed."
              data={[
                { name: 'In the hole', value: line.holes, color: 'primary' },
                { name: 'On the board', value: line.boards, color: 'info' },
                { name: 'Off the board', value: off, color: 'grey' },
              ]}
              isDonut
              centerLabel={`${line.inPct}% in`}
              showLabels
              labelsType="percent"
              height={280}
              showTable
            />
          </ChartPanel>
        </Cell>
      </Grid>
    </Page>
  );
}
