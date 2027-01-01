import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Breadcrumb,
  Flex,
  Icon,
  IconButton,
} from '@allxsmith/bestax-bulma';
import {
  MessageFeed,
  WritingBox,
  type FeedPerson,
  type MessageFeedProps,
} from '../blocks/message-feed';
import {
  useTeam,
  type TeamChannel,
  type TeamMessage,
} from '../blocks/scripted-team';
import { addressOf, useHumbrook } from './humbrook';

/** One message with its replies, and the box to write another. */
export function RepliesColumn({
  topic,
  channel,
  feed,
  members,
  onClose,
  takesFocus,
}: {
  topic: TeamMessage;
  channel: TeamChannel;
  feed: MessageFeedProps;
  members: FeedPerson[];
  onClose: () => void;
  /** Whether it was just opened, by someone who should land in it. */
  takesFocus: boolean;
}) {
  const team = useTeam();
  const { person, drafts, setDraft } = useHumbrook();
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (takesFocus) closeRef.current?.focus();
    // Only as it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const name =
    topic.who === team.me
      ? 'Your message'
      : `${person(topic.who)?.first ?? 'A teammate'}’s message`;
  const place = `${topic.channel}/${topic.id}`;

  return (
    <section className="conversation" aria-label="Replies">
      <Flex className="conversation-head" alignItems="center" gap="2">
        <Breadcrumb size="small" flexGrow="1" mb="0">
          <li>
            <Link to={addressOf(channel.id)}>
              <Icon name={channel.icon} size="small" />
              <span>{channel.name}</span>
            </Link>
          </li>
          <li className="is-active">
            <span aria-current="page">{name}</span>
          </li>
        </Breadcrumb>
        <IconButton
          ref={closeRef}
          color="ghost"
          icon={<Icon name="xmark" />}
          aria-label="Close the replies"
          onClick={onClose}
        />
      </Flex>
      <div className="conversation-feed">
        <MessageFeed {...feed} thread={topic.id} label={`Replies, ${name}`} />
      </div>
      <Block className="conversation-write" mb="0">
        <WritingBox
          to="the replies"
          people={members}
          allowFiles={false}
          value={drafts[place] ?? ''}
          onChange={text => setDraft(place, text)}
          onSend={({ text }) =>
            void team.post(topic.channel, text, { thread: topic.id })
          }
        />
      </Block>
    </section>
  );
}
