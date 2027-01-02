import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Flex,
  Icon,
  IconButton,
  Menu,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { PersonPicture } from '../blocks/channel-list';
import {
  timeIn,
  useCalls,
  useTeam,
  useTeamTime,
  useTeamView,
  type TeamChannel,
} from '../blocks/scripted-team';
import { directId } from '../data/direct';
import { addressOf, useHumbrook } from './humbrook';
import { useSeenAs } from './useConversations';

/** Who is in the channel, by the workshop they're in, and what they're doing. */
export function PeopleColumn({
  channel,
  onClose,
}: {
  channel: TeamChannel;
  onClose: () => void;
}) {
  const { script, me } = useTeam();
  const team = useTeamView();
  const seenAs = useSeenAs();
  // Whoever reads this column sees who talks in the channel's own call, so it
  // says that of the visitor too, and otherwise only what they chose.
  const isTalking = useCalls().some(
    call =>
      call.isLive &&
      !call.isPrivate &&
      call.channel === channel.id &&
      call.people.some(({ who, part }) => who === me && part === 'talking')
  );
  const people = team.people.map(person =>
    person.id === me && !isTalking ? { ...person, ...seenAs } : person
  );
  const time = useTeamTime();
  const { picture } = useHumbrook();
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => closeRef.current?.focus(), []);

  return (
    <section className="conversation" aria-label="People in this channel">
      <Flex className="conversation-head" alignItems="center" gap="2">
        <Title as="h2" textSize="6" flexGrow="1" mb="0">
          People in {channel.name}
        </Title>
        <IconButton
          ref={closeRef}
          color="ghost"
          icon={<Icon name="xmark" />}
          aria-label="Close the people"
          onClick={onClose}
        />
      </Flex>
      <div className="people-column">
        <Menu aria-label="People in this channel">
          {script.places.map(({ id: place, name, timeZone }) => {
            const here = people.filter(
              person =>
                person.place === place && channel.members.includes(person.id)
            );
            if (!here.length) return null;
            const row = (person: (typeof here)[number]) => (
              <Flex alignItems="center" gap="3">
                <PersonPicture
                  size={36}
                  person={{ ...person, picture: picture(person.id) }}
                />
                <Span className="people-row">
                  <Span textWeight="medium">
                    {person.name}
                    {person.id === me && ' (you)'}
                  </Span>
                  <Span textSize="7">
                    {person.role}. {person.now}.
                  </Span>
                </Span>
              </Flex>
            );
            return (
              <Block key={place} mb="5">
                <Menu.Label>
                  {name}, {timeIn(time, timeZone)}
                </Menu.Label>
                <Menu.List>
                  {here.map(person => (
                    <Menu.Item
                      key={person.id}
                      as={Link}
                      to={
                        person.id === me
                          ? '/app/you'
                          : addressOf(directId(person.id))
                      }
                    >
                      {row(person)}
                    </Menu.Item>
                  ))}
                </Menu.List>
              </Block>
            );
          })}
        </Menu>
      </div>
    </section>
  );
}
