import { useState } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Button,
  Cell,
  EmptyState,
  Flex,
  Grid,
  Icon,
  IconButton,
  Input,
  Paragraph,
  SegmentedControl,
  Span,
  Switch,
  Title,
} from '@allxsmith/bestax-bulma';
import { PersonPicture } from '../blocks/channel-list';
import {
  useMyTimeZone,
  useTeam,
  useTeamTime,
  useTeamView,
  type TeamPresence,
} from '../blocks/scripted-team';
import { TeamPage } from '../composites/TeamPage';
import { addressOf, useHumbrook } from '../composites/humbrook';
import { useSeenAs } from '../composites/useConversations';
import { zoneNote } from '../composites/useTeamData';
import { useWidth } from '../composites/useWidth';
import { counted } from '../composites/words';
import { directId } from '../data/direct';
import type { Seen } from '../data/keep';

const isAround = ({ state }: TeamPresence) =>
  state === 'here' || state === 'call';

/** What the team sees of the visitor, which only the visitor changes. */
function SeenCard() {
  const { me } = useTeam();
  const { person, picture, seen, setSeen } = useHumbrook();
  const seenAs = useSeenAs();
  const isPhone = useWidth() === 'phone';
  return (
    <section aria-labelledby="seen-as">
      <Box mb="5">
        <Flex alignItems="center" gap="1.5" flexWrap="wrap">
          <PersonPicture
            size={52}
            person={{
              name: person(me)?.name ?? '',
              state: seenAs.state,
              picture: picture(me),
            }}
          />
          <div className="people-words">
            <Title as="h2" id="seen-as" textSize="6" mb="0">
              What the team sees of you
            </Title>
            <Paragraph mb="0" role="status">
              {seenAs.now}
            </Paragraph>
          </div>
          <SegmentedControl
            className="pills"
            aria-label="How you are"
            size={isPhone ? undefined : 'small'}
            value={seen.state}
            onChange={state =>
              setSeen({ ...seen, state: state as Seen['state'] })
            }
          >
            <SegmentedControl.Segment value="here">
              Around
            </SegmentedControl.Segment>
            <SegmentedControl.Segment value="quiet">
              Heads down
            </SegmentedControl.Segment>
            <SegmentedControl.Segment value="away">
              Away
            </SegmentedControl.Segment>
          </SegmentedControl>
        </Flex>
        <div className="people-says">
          <Switch
            checked={seen.saysWhat}
            onChange={event =>
              setSeen({ ...seen, saysWhat: event.target.checked })
            }
            aria-describedby="says-what"
          >
            Say what I’m doing
          </Switch>
          <Paragraph id="says-what" className="is-quiet" textSize="7" mb="0">
            Off, they see only that you’re around. Humbrook never works it out
            from your keys, your calendar or your camera.
          </Paragraph>
        </div>
      </Box>
    </section>
  );
}

function PersonCard({ person }: { person: TeamPresence }) {
  const { picture, drafts, setDraft } = useHumbrook();
  const { id, name, first, role, now, state } = person;
  const place = directId(id);
  const ask =
    state === 'away'
      ? {
          name: 'Ask when they’re back',
          words: 'When are you back? I’d like five minutes, no hurry.',
        }
      : state === 'quiet'
        ? {
            name: 'Ask when they’re free',
            words: 'When would five minutes suit you? No hurry.',
          }
        : undefined;
  const link = {
    as: Link,
    to: addressOf(place),
    state: { isWriting: true },
  };
  return (
    <Box className="person" mb="0">
      <PersonPicture size={52} person={{ name, state, picture: picture(id) }} />
      <div className="people-words">
        <Title as="h3" textSize="6" mb="0">
          {name}
        </Title>
        <Paragraph className="is-quiet" textSize="7" mb="0">
          {role}
        </Paragraph>
        <Paragraph mb="0">{now}</Paragraph>
      </div>
      {ask ? (
        <Button
          {...link}
          className="person-ask"
          size="small"
          // What they had begun to write is theirs to finish.
          onClick={() => drafts[place] || setDraft(place, ask.words)}
        >
          <Icon name="bell" size="small" />
          <Span>{ask.name}</Span>
        </Button>
      ) : (
        <IconButton
          {...link}
          icon={<Icon name="comment" />}
          aria-label={`Write to ${first}`}
        />
      )}
    </Box>
  );
}

/** Who is around, where they are, and what time it is there. */
export function People() {
  const { script, me } = useTeam();
  const time = useTeamTime();
  const mine = useMyTimeZone();
  const isPhone = useWidth() === 'phone';
  const [query, setQuery] = useState('');
  const [who, setWho] = useState('everyone');
  const team = useTeamView().people.filter(
    ({ id, isGuest }) => id !== me && !isGuest
  );
  const around = team.filter(isAround).length;
  const words = query.trim().toLowerCase();
  const shown = team.filter(
    person =>
      (who === 'everyone' || isAround(person)) &&
      `${person.name} ${person.role} ${person.now}`
        .toLowerCase()
        .includes(words)
  );

  return (
    <TeamPage
      icon="users"
      name="People"
      about={`${counted(around)} of ${counted(team.length).toLowerCase()} ${around === 1 ? 'is' : 'are'} around`}
    >
      <div className="people">
        <SeenCard />
        <Flex gap="1.5" flexWrap="wrap" alignItems="center" mb="5">
          <div className="people-find">
            <Input
              type="search"
              aria-label="Find a person"
              placeholder="A name, or what they do"
              iconLeft={<Icon name="magnifying-glass" />}
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
          </div>
          <SegmentedControl
            className="pills"
            size={isPhone ? undefined : 'small'}
            aria-label="Show"
            value={who}
            onChange={setWho}
          >
            <SegmentedControl.Segment value="everyone">
              Everyone {team.length}
            </SegmentedControl.Segment>
            <SegmentedControl.Segment value="around">
              Around now {around}
            </SegmentedControl.Segment>
          </SegmentedControl>
        </Flex>
        {script.places.map(({ id, name, timeZone }) => {
          const here = shown.filter(({ place }) => place === id);
          if (!here.length) return null;
          const { time: there, note } = zoneNote(time, timeZone, mine);
          return (
            <section key={id} aria-labelledby={`place-${id}`}>
              <Title as="h2" id={`place-${id}`} textSize="5" mb="3">
                {name} <Span textWeight="normal">{there}</Span>
                <Span
                  className="is-quiet"
                  textSize="7"
                  textWeight="normal"
                  ml="3"
                >
                  {note}
                </Span>
              </Title>
              <Grid
                isFixed
                fixedColsMobile={1}
                fixedColsTablet={2}
                gap={1.5}
                mb="6"
              >
                {here.map(person => (
                  <Cell key={person.id} className="person-place">
                    <PersonCard person={person} />
                  </Cell>
                ))}
              </Grid>
            </section>
          );
        })}
        {!shown.length && (
          <EmptyState
            icon={<Icon name="users" size="large" />}
            title="Nobody by that name"
            titleAs="h2"
            description="Try what they do, such as paint or orders."
          />
        )}
      </div>
    </TeamPage>
  );
}
