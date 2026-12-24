import { useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  Block,
  Box,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  IconText,
  Level,
  Paragraph,
  Section,
  Select,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import { TeamMark } from '../blocks/league-kit';
import { PageHead } from '../composites/PageHead.tsx';
import {
  SEASON,
  TOWNS,
  groupOf,
  homeOf,
  isGroup,
  rosterOf,
  teamOf,
} from '../data/league.ts';
import { nextGameOf, placeOf, recordLine } from '../data/season.ts';
import { shortDay } from '../data/dates.ts';

/** One figure of a team's card: the number over what it counts. */
function Figure({ value, label }: { value: string | number; label: string }) {
  return (
    <Level.Item textAlign="centered" py="3">
      <Block mb="0">
        <Title as="p" textSize="4" mb="1">
          {value}
        </Title>
        <Paragraph textSize="7" textColor="grey">
          {label}
        </Paragraph>
      </Block>
    </Level.Item>
  );
}

export function Teams() {
  const params = useParams();
  const id = isGroup(params.group) ? params.group : 'u12';
  const group = groupOf(id);
  const [only, setOnly] = useState('');
  const places = new Map(
    TOWNS.map(town => [town.id, group.scored ? placeOf(id, town.id) : null])
  );
  // Best first where the group keeps a table, and by town where it doesn't.
  const towns = [...TOWNS].sort((a, b) =>
    group.scored
      ? places.get(a.id)!.rank - places.get(b.id)!.rank
      : a.name.localeCompare(b.name)
  );
  return (
    <Section>
      <Container>
        <PageHead
          eyebrow={`${SEASON} · ${group.label}`}
          icon="people-group"
          title="Teams"
          text="One team for each town in every age group. Pick an age group above, or a town."
          actions={
            <Select
              aria-label="Town"
              value={only}
              onChange={event => setOnly(event.target.value)}
            >
              <option value="">All towns</option>
              {TOWNS.map(town => (
                <option key={town.id} value={town.id}>
                  {town.name}
                </option>
              ))}
            </Select>
          }
        />
        <Columns isMultiline>
          {towns
            .filter(town => !only || town.id === only)
            .map(town => {
              const team = teamOf(id, town.id);
              const place = places.get(town.id);
              const next = nextGameOf(id, town.id);
              return (
                <Column key={town.id} sizeTablet="half" sizeDesktop="one-third">
                  <Box p="0" mb="0" overflow="clipped" fullHeight>
                    {/* A stripe of the team's color along the card's top. */}
                    <Block bgColor={town.tone} pt="2" mb="0" />
                    <Flex alignItems="center" gap="4" p="5">
                      <TeamMark team={team} size="large" />
                      <Block mb="0">
                        <Paragraph textSize="7" textColor="grey">
                          {town.name}
                        </Paragraph>
                        <Title as="h2" textSize="4" mb="2">
                          <Link to={`/teams/${team.id}`}>{town.nick}</Link>
                        </Title>
                        <Flex gap="1">
                          <Tag>{group.label}</Tag>
                          {place && (
                            <PaleTag
                              color={place.first ? 'warning' : 'primary'}
                            >
                              {place.place}
                            </PaleTag>
                          )}
                        </Flex>
                      </Block>
                    </Flex>
                    <Level
                      isMobile
                      mb="0"
                      style={{ background: 'var(--bulma-scheme-main-bis)' }}
                    >
                      {place ? (
                        <>
                          <Figure value={recordLine(place.row)} label="W–L–T" />
                          <Figure value={place.row.points} label="Points" />
                        </>
                      ) : (
                        next && (
                          <Figure
                            value={shortDay(next.date)}
                            label="Next game"
                          />
                        )
                      )}
                      <Figure
                        value={rosterOf(id, town.id).length}
                        label="Players"
                      />
                    </Level>
                    <Block p="5" mb="0">
                      <IconText
                        display="inline-flex"
                        flexWrap="nowrap"
                        mb="2"
                        iconProps={{
                          name: 'clipboard-user',
                          textColor: 'grey',
                        }}
                      >
                        Head coach <Strong>{town.coaches[id]}</Strong>
                      </IconText>
                      <IconText
                        display="inline-flex"
                        flexWrap="nowrap"
                        mb="4"
                        iconProps={{ name: 'location-dot', textColor: 'grey' }}
                      >
                        <Link to={`/rinks#${town.rink}`}>{homeOf(town)}</Link>
                      </IconText>
                      <Paragraph textWeight="medium">
                        <Link
                          to={`/teams/${team.id}`}
                          aria-label={`${team.name}: roster and schedule`}
                        >
                          <IconText>
                            <span>Roster and schedule</span>
                            <Icon name="arrow-right" />
                          </IconText>
                        </Link>
                      </Paragraph>
                    </Block>
                  </Box>
                </Column>
              );
            })}
        </Columns>
      </Container>
    </Section>
  );
}
