import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Cell,
  EmptyState,
  Flex,
  Grid,
  Icon,
  IconText,
  Input,
  Link,
  Paragraph,
  SegmentedControl,
  Span,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { FormChips, TeamMark } from '../blocks/league-kit';
import { Page } from '../composites/Page';
import { PageHead } from '../composites/PageHead';
import { PlayerChip, TeamTags } from '../composites/People';
import { SEASON } from '../data/dates';
import { DIVISIONS, TEAMS, type Division } from '../data/league';
import { TABLES, lineOf } from '../data/season';

/** Every team as a card, by division or by a name typed in the search. */
export function Teams() {
  const [query, setQuery] = useState('');
  const [division, setDivision] = useState<'all' | Division>('all');
  const asked = query.trim().toLowerCase();
  const teams = DIVISIONS.flatMap(d => TABLES[d].map(line => line.team)).filter(
    team =>
      (division === 'all' || team.division === division) &&
      (!asked ||
        team.name.toLowerCase().includes(asked) ||
        team.players.some(player => player.name.toLowerCase().includes(asked)))
  );
  return (
    <Page>
      <PageHead
        eyebrow={`${SEASON} · ${TEAMS.length} teams`}
        title="Teams"
        text="Two throwers a team, in two divisions. Every team plays the rest of its division twice."
      />
      <Flex gap="3" flexWrap="wrap" mb="5">
        <Input
          type="search"
          aria-label="Find a team or player"
          placeholder="Find a team or player"
          iconLeftName="magnifying-glass"
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
        <SegmentedControl
          color="primary"
          aria-label="Division"
          value={division}
          onChange={value => setDivision(value as 'all' | Division)}
        >
          <SegmentedControl.Segment value="all">All</SegmentedControl.Segment>
          {DIVISIONS.map(d => (
            <SegmentedControl.Segment key={d} value={d}>
              {d}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      </Flex>
      <Paragraph textSize="7" textColor="grey" mb="4" role="status">
        {teams.length === 1 ? '1 team' : `${teams.length} teams`}
      </Paragraph>
      {teams.length === 0 ? (
        <EmptyState
          icon="people-group"
          title="No team by that name"
          description="Try a shorter search, or look in both divisions."
        />
      ) : (
        <Grid
          isFixed
          fixedCols={1}
          fixedColsTablet={2}
          fixedColsDesktop={3}
          gap={5}
        >
          {teams.map(team => {
            const line = lineOf(team);
            return (
              <Cell key={team.id}>
                <Box mb="0" fullHeight>
                  <Flex gap="4" alignItems="center" mb="4">
                    <TeamMark team={team} size="large" />
                    <Block mb="0">
                      <Title as="h2" textSize="5" mb="2">
                        <Link
                          as={RouterLink}
                          to={`/teams/${team.id}`}
                          textColor="inherit"
                        >
                          {team.name}
                        </Link>
                      </Title>
                      <Tags>
                        <TeamTags team={team} />
                      </Tags>
                    </Block>
                  </Flex>
                  <Grid isFixed fixedCols={3} gap={2} mb="4">
                    {[
                      ['Record', `${line.w}–${line.l}`],
                      [
                        'Points',
                        line.diff > 0 ? `+${line.diff}` : `−${-line.diff}`,
                      ],
                      ['Four-baggers', String(line.fours)],
                    ].map(([label, value]) => (
                      <Cell key={label}>
                        <Span display="block" textSize="7" textColor="grey">
                          {label}
                        </Span>
                        <Span
                          display="block"
                          textSize="5"
                          textWeight="semibold"
                        >
                          {value}
                        </Span>
                      </Cell>
                    ))}
                  </Grid>
                  <Flex flexDirection="column" gap="2" mb="4">
                    {team.players.map(player => (
                      <PlayerChip key={player.id} player={player} />
                    ))}
                  </Flex>
                  <Flex
                    justifyContent="space-between"
                    alignItems="center"
                    flexWrap="wrap"
                    gap="2"
                  >
                    <FormChips form={line.results.slice(-5)} />
                    <Link
                      as={RouterLink}
                      to={`/teams/${team.id}`}
                      textSize="7"
                      textWeight="semibold"
                      aria-label={`${team.name}: team page`}
                    >
                      <IconText>
                        <span>Team page</span>
                        <Icon name="arrow-right" size="small" />
                      </IconText>
                    </Link>
                  </Flex>
                </Box>
              </Cell>
            );
          })}
        </Grid>
      )}
    </Page>
  );
}
