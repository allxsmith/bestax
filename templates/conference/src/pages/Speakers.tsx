import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Column,
  Columns,
  EmptyState,
  Flex,
  Icon,
  Input,
  Link,
  Paragraph,
  Title,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';
import { TeamGrid } from '../blocks/team-grid';
import { PageHead } from '../composites/PageHead';
import { ToneTag } from '../composites/ToneTag';
import {
  FILTER_TRACKS,
  SPEAKERS,
  TRACKS,
  talkById,
  type TrackId,
} from '../content';
import { speakerPerson } from '../people';

const KEYNOTES = SPEAKERS.filter(person => person.track === 'keynote');
const REST = SPEAKERS.filter(person => person.track !== 'keynote');
const SLOTS: Record<string, string> = {
  'amara-okafor': 'Opening keynote · Thu 9:30 AM',
  'oskar-lund': 'Closing keynote · Fri 4:40 PM',
};

export function Speakers() {
  const [track, setTrack] = useState<TrackId | null>(null);
  const [query, setQuery] = useState('');
  const words = query.trim().toLowerCase();
  const matches = (person: (typeof SPEAKERS)[number]) =>
    !words ||
    [person.name, person.company, talkById(person.talk)?.title ?? '']
      .join(' ')
      .toLowerCase()
      .includes(words);
  // A keynote has no track, so only the search narrows them.
  const keynotes = KEYNOTES.filter(matches);
  const people = REST.filter(
    person => (!track || person.track === track) && matches(person)
  );
  return (
    <>
      <PageHead
        crumbs={[['Speakers']]}
        title="Speakers"
        text="Thirty-six people who build, design and test for the web, from fourteen countries. Eleven are giving their first conference talk."
      />
      <Band>
        <Columns>
          {keynotes.map(person => (
            <Column key={person.id} size="half">
              <Box fullHeight>
                <Flex alignItems="center" gap="5" flexWrap="wrap">
                  <Avatar
                    name={person.name}
                    size={96}
                    color={person === KEYNOTES[0] ? 'primary' : 'info'}
                  />
                  <Block mb="0" flexGrow="1">
                    <ToneTag tone="warning" icon="star" isRounded>
                      {SLOTS[person.id]}
                    </ToneTag>
                    <Title
                      as="h2"
                      textSize="4"
                      textWeight="semibold"
                      mt="2"
                      mb="1"
                    >
                      <Link
                        as={RouterLink}
                        to={`/speakers/${person.id}`}
                        textColor="inherit"
                      >
                        {person.name}
                      </Link>
                    </Title>
                    <Paragraph textSize="7">
                      {person.role}, {person.company}
                    </Paragraph>
                    <Paragraph textWeight="medium" mt="2">
                      {talkById(person.talk)?.title}
                    </Paragraph>
                  </Block>
                </Flex>
              </Box>
            </Column>
          ))}
        </Columns>

        <Columns isVCentered isDesktop mt="5" mb="4">
          <Column>
            <Flex role="group" aria-label="Tracks" flexWrap="wrap" gap="2">
              <ToggleButton
                size="small"
                isRounded
                color="primary"
                pressed={!track}
                onPressedChange={() => setTrack(null)}
              >
                Everyone
              </ToggleButton>
              {FILTER_TRACKS.map(id => (
                <ToggleButton
                  key={id}
                  size="small"
                  isRounded
                  color="primary"
                  pressed={track === id}
                  onPressedChange={on => setTrack(on ? id : null)}
                >
                  <Icon name={TRACKS[id].icon} size="small" />
                  <span>{TRACKS[id].label}</span>
                </ToggleButton>
              ))}
            </Flex>
          </Column>
          <Column size="one-third">
            <Input
              type="search"
              aria-label="Search by name, company or topic"
              placeholder="Search by name, company or topic"
              iconLeftName="magnifying-glass"
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
          </Column>
        </Columns>

        {people.length > 0 && (
          <TeamGrid
            layout="stacked"
            surface="card"
            avatarSize={64}
            nameAs="h2"
            columns={{ mobile: 1, tablet: 2, desktop: 4 }}
            people={people.map(speakerPerson)}
          />
        )}
        {people.length + keynotes.length === 0 && (
          <EmptyState
            icon={<Icon name="magnifying-glass" />}
            title="No speakers match"
            titleAs="h2"
            description="Try another track or a shorter search."
          >
            <EmptyState.Actions>
              <Button
                onClick={() => {
                  setTrack(null);
                  setQuery('');
                }}
              >
                Show everyone
              </Button>
            </EmptyState.Actions>
          </EmptyState>
        )}
        <Paragraph
          textAlign="centered"
          textColor="grey"
          textSize="7"
          mt="5"
          role="status"
        >
          Showing {people.length + keynotes.length} of {SPEAKERS.length}{' '}
          announced so far · more are announced every Tuesday
        </Paragraph>
      </Band>
    </>
  );
}
