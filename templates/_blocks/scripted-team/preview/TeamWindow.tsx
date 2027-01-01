import { useState } from 'react';
import {
  ChatEntry,
  ChatThread,
  Composer,
  FileCard,
  Markdown,
} from '@allxsmith/bestax-ai';
import {
  Block,
  Box,
  CodeBlock,
  Emphasis,
  Flex,
  Icon,
  IconText,
  Paragraph,
  Progress,
  Select,
  Span,
  SubTitle,
  Strong,
  Tag,
  Tags,
  Title,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import {
  PauseTeam,
  PausedNotice,
  timeIn,
  useCall,
  useMyTimeZone,
  useTeam,
  useTeamTime,
  useTeamView,
  type TeamAttachment,
  type TeamMessage,
} from './blocks/scripted-team';

const mmss = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** How the call stands, in words, with the voice's loudness as a bar. */
function CallStrip() {
  const { me, script, setHand } = useTeam();
  const call = useCall();
  const { title } = script.call;
  if (!call.isLive)
    return (
      <Paragraph textSize="7" mb="3">
        <Strong>{title}</Strong> is over. It took {mmss(call.seconds)}.
      </Paragraph>
    );
  const nameOf = (id: string) =>
    script.people.find(person => person.id === id)?.first ?? id;
  const { counts, hands, sharing, speaking } = call;
  const line = call.lines.find(({ id }) => id === speaking?.line);
  const isHandUp = hands.some(({ who }) => who === me);
  const soundOnly = call.people.filter(({ isSoundOnly }) => isSoundOnly);
  return (
    <Block mb="5">
      <Flex justifyContent="space-between" alignItems="center" gap="3" mb="2">
        <Paragraph textSize="7">
          <Strong>{title}</Strong>, live for {mmss(call.seconds)}.{' '}
          {counts.talking} talking, {counts.listening} listening,{' '}
          {counts.reading} reading.
        </Paragraph>
        <ToggleButton size="small" pressed={isHandUp} onPressedChange={setHand}>
          <Icon name="hand" />
          <Span>Hand up</Span>
        </ToggleButton>
      </Flex>
      <Paragraph textSize="7" style={{ minHeight: '3em' }}>
        {line ? (
          <>
            <Strong>{nameOf(line.who)}</Strong> is saying: “{line.heard}”
          </>
        ) : (
          'Nobody is speaking just now.'
        )}
      </Paragraph>
      <Progress
        size="small"
        color="warning"
        value={speaking?.level ?? 0}
        max={1}
        aria-label="How loud the voice is"
        mb="2"
      />
      <Tags mb="0">
        {sharing && (
          <Tag>
            <Icon name="display" size="small" />
            <Span>
              {nameOf(sharing.who)} shows {sharing.what.toLowerCase()}
            </Span>
          </Tag>
        )}
        {soundOnly.map(({ who }) => (
          <Tag key={who}>
            <Icon name="video-slash" size="small" />
            <Span>{nameOf(who)}, sound only</Span>
          </Tag>
        ))}
        {hands.map(({ who }) => (
          <Tag key={who} color="warning">
            <Icon name="hand" size="small" />
            <Span>{nameOf(who)} has a hand up</Span>
          </Tag>
        ))}
      </Tags>
    </Block>
  );
}

/** What came with a message. A picture is in words, since the app draws it. */
function Attachment({ attachment }: { attachment: TeamAttachment }) {
  if (attachment.kind === 'file')
    return <FileCard file={{ name: attachment.name, size: attachment.size }} />;
  if (attachment.kind === 'code')
    return (
      <CodeBlock
        code={attachment.code}
        language={attachment.language}
        size="small"
      />
    );
  return (
    <IconText
      iconProps={{ name: 'image' }}
      textSize="7"
      display="inline-flex"
      flexWrap="nowrap"
    >
      {attachment.alt}
    </IconText>
  );
}

/** One message. */
function Entry({ message }: { message: TeamMessage }) {
  const { me, script, react } = useTeam();
  const timeZone = useMyTimeZone();
  const nameOf = (id: string) =>
    script.people.find(person => person.id === id)?.name ?? id;
  const quoted = script.call.lines.find(({ id }) => id === message.quotes);
  return (
    <ChatEntry
      sender="assistant"
      hasBubble={false}
      showName
      nameAs="h3"
      name={
        <>
          {nameOf(message.who)}{' '}
          <Span textSize="7" textWeight="normal">
            {timeIn(message.at, timeZone)}
          </Span>
        </>
      }
      actions={
        message.reactions.length > 0 && (
          <Tags mb="0">
            {message.reactions.map(({ emoji, who }) => (
              <ToggleButton
                key={emoji}
                size="small"
                isRounded
                pressed={who.includes(me)}
                onPressedChange={() => react(message.id, emoji)}
                aria-label={`${emoji}, chosen by ${who.map(nameOf).join(', ')}`}
              >
                {emoji} {who.length}
              </ToggleButton>
            ))}
          </Tags>
        )
      }
    >
      {quoted && (
        <Paragraph textSize="7">
          To {nameOf(quoted.who)}, who said “{quoted.text}”
        </Paragraph>
      )}
      <Markdown content={message.text} topHeadingAs="h4" />
      {message.attachments?.map(attachment => (
        <Attachment key={attachment.kind} attachment={attachment} />
      ))}
    </ChatEntry>
  );
}

/** The channel's messages and, in the call's channel, what was said, in order. */
function Messages({ channel }: { channel: string }) {
  const { script } = useTeam();
  const { messages } = useTeamView();
  const { call } = script;
  // The time moves once a second, so a line that is still being said stays
  // out of the log, which a screen reader would read again at every word.
  const now = useTeamTime();
  const typed = messages
    .filter(message => message.channel === channel && !message.thread)
    .map(message => ({
      at: message.at,
      entry: <Entry key={message.id} message={message} />,
    }));
  const said =
    channel === call.channel
      ? call.lines
          .filter(line => call.openedAt + line.to * 1000 <= now)
          .map(line => ({
            at: call.openedAt + line.from * 1000,
            entry: (
              <ChatEntry
                key={line.id}
                sender="assistant"
                hasBubble={false}
                showName
                nameAs="h3"
                name={`${script.people.find(({ id }) => id === line.who)?.first} said, ${mmss(line.from)}`}
              >
                <Paragraph>
                  <Emphasis>“{line.text}”</Emphasis>
                </Paragraph>
              </ChatEntry>
            ),
          }))
      : [];
  return (
    <ChatThread height="19rem" mb="2" aria-label="Messages">
      {[...typed, ...said]
        .sort((a, b) => a.at - b.at)
        .map(({ entry }) => entry)}
    </ChatThread>
  );
}

/** One person's window: a channel, its messages, who is typing and the composer. */
export function TeamWindow() {
  const { me, script, post, setTyping } = useTeam();
  const { typing, isShared } = useTeamView();
  const now = useTeamTime();
  const timeZone = useMyTimeZone();
  const person = script.people.find(({ id }) => id === me)!;
  const [picked, setPicked] = useState(script.call.channel);
  const channel = script.channels.find(({ id }) => id === picked)!;
  const typists = typing
    .filter(one => one.channel === picked)
    .map(({ who }) => script.people.find(({ id }) => id === who)?.first);
  return (
    <Box>
      <Flex
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap="2"
        mb="3"
      >
        <Title as="h2" size="6" mb="0">
          {person.name}
          {person.isGuest ? ', a guest' : ''}, {timeIn(now, timeZone)}
        </Title>
        <PauseTeam />
      </Flex>
      <PausedNotice mb="3" />
      {!isShared && (
        <Paragraph textSize="7" mb="3">
          This browser keeps its windows apart, so this one has the team to
          itself.
        </Paragraph>
      )}
      {person.isGuest ? (
        <SubTitle as="p" size="6" mb="3">
          {channel.name}. You’re a guest in this call only.
        </SubTitle>
      ) : (
        <Flex alignItems="center" gap="3" flexWrap="wrap" mb="3">
          <Select
            size="small"
            aria-label="Channel"
            value={picked}
            onChange={event => {
              setTyping(picked, false);
              setPicked(event.target.value);
            }}
          >
            {script.channels.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </Select>
          <Paragraph textSize="7">{channel.about}</Paragraph>
        </Flex>
      )}
      {picked === script.call.channel && <CallStrip />}
      <Messages key={picked} channel={picked} />
      <Paragraph textSize="7" style={{ minHeight: '1.5em' }} mb="1">
        {typists.length > 0 &&
          `${typists.join(' and ')} ${typists.length > 1 ? 'are' : 'is'} typing`}
      </Paragraph>
      <Composer
        key={`${picked}-composer`}
        allowFiles={false}
        placeholder={`Write to ${channel.name}`}
        aria-label={`Message to ${channel.name}`}
        onChange={text => setTyping(picked, text !== '')}
        onSubmit={({ text }) => post(picked, text)}
      />
    </Box>
  );
}
