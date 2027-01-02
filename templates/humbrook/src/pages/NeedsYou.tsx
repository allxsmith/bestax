import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  EmptyState,
  Flex,
  Icon,
  Paragraph,
  Span,
  StatusRegion,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../blocks/lost-focus';
import { KNOCK_ANSWERS } from '../blocks/live-call';
import { Bars, WritingBox, clockTime } from '../blocks/message-feed';
import {
  timeIn,
  useCall,
  useMyTimeZone,
  useTeam,
  type TeamKnock,
} from '../blocks/scripted-team';
import { Face } from '../composites/Face';
import { TeamPage } from '../composites/TeamPage';
import { JotMark } from '../composites/drawings';
import { addressOf, linkTo, useHumbrook } from '../composites/humbrook';
import { useUnread } from '../composites/useConversations';
import {
  readersOf,
  useAnswerKnock,
  useWaitingKnocks,
} from '../composites/useKnocks';
import {
  useChannelName,
  useChannels,
  useNeeds,
  useWaiting,
  type Waiting,
} from '../composites/useTeamData';
import { counted, either, plain, withoutName } from '../composites/words';
import { CATCH_UPS, LEFT, jotReads } from '../data/catchup';
import { directWith } from '../data/direct';

/** Where a message and its replies are. */
const repliesTo = ({ about }: Waiting) =>
  `${addressOf(about.channel)}/${encodeURIComponent(about.id)}`;

function OpenLink({ need, who }: { need: Waiting; who: string }) {
  return (
    <Button as={Link} to={repliesTo(need)} size="small" color="ghost">
      <Span>
        Open<Span visibility="sr-only"> {who}’s message</Span>
      </Span>
      <Icon name="arrow-right" size="small" />
    </Button>
  );
}

/** A knock that waits for an answer, with the same three the door gives it. */
function KnockNeed({ knock }: { knock: TeamKnock }) {
  const answer = useAnswerKnock();
  const { person } = useHumbrook();
  const timeZone = useMyTimeZone();
  return (
    <li>
      <Box className="need" mb="0">
        <Face id={knock.from} />
        <div className="need-words">
          <Title as="h2" textSize="6" mb="0">
            {person(knock.from)?.first ?? 'Someone'}
            <Span className="is-quiet" textSize="7" textWeight="normal" ml="2">
              Knocking, {timeIn(knock.at, timeZone)}
            </Span>
          </Title>
          <Paragraph mt="1" mb="0">
            {knock.reason}
          </Paragraph>
          <Paragraph className="is-quiet" textSize="7" mt="1" mb="0">
            {knock.minutes} minutes, {readersOf(knock)}.
          </Paragraph>
          <Buttons mt="3" mb="0">
            {KNOCK_ANSWERS.map(({ answer: how, icon, name }) => (
              <Button
                key={how}
                size="small"
                className={how === 'now' ? 'soft-choice' : undefined}
                onClick={() => answer(knock, how)}
              >
                <Icon name={icon} size="small" />
                <Span>{name}</Span>
              </Button>
            ))}
          </Buttons>
        </div>
      </Box>
    </li>
  );
}

/** One question or decision, with ways to answer it where it stands. */
function NeedCard({ need }: { need: Waiting }) {
  const team = useTeam();
  const { people, person, drafts, setDraft } = useHumbrook();
  const nameOf = useChannelName();
  const channels = useChannels();
  const timeZone = useMyTimeZone();
  const { about, answer, kind, by, said, choices } = need;
  const who = person(about.who)?.first ?? 'Someone';
  const draft = `${about.channel}/${about.id}`;
  const [isWriting, setIsWriting] = useState(Boolean(drafts[draft]));
  const cardRef = useRef<HTMLLIElement>(null);
  const wordsRef = useRef<HTMLButtonElement>(null);

  // The box and the button that opens it take turns, and so does the focus. It
  // moves before the next key, so nothing typed straight after is lost.
  const wasWritingRef = useRef(isWriting);
  useLayoutEffect(() => {
    if (wasWritingRef.current === isWriting) return;
    wasWritingRef.current = isWriting;
    const box = cardRef.current?.querySelector('textarea');
    (isWriting ? box : wordsRef.current)?.focus();
  }, [isWriting]);

  const reply = (text: string) =>
    void team.post(about.channel, text, { thread: about.id });

  // The buttons go with the answer, so the line that stands for it has the
  // focus after.
  const isAnswered = answer !== undefined;
  const wasAnsweredRef = useRef(isAnswered);
  useEffect(() => {
    if (isAnswered && !wasAnsweredRef.current) focusIfLost(cardRef.current);
    wasAnsweredRef.current = isAnswered;
  }, [isAnswered]);

  if (isAnswered) {
    const choice = choices.find(({ says }) => says === answer);
    return (
      <li ref={cardRef} tabIndex={-1} className="need is-answered">
        <Icon name="check" />
        <Span flexGrow="1">
          You told {who}: <Strong>{choice?.label ?? plain(answer)}</Strong>
        </Span>
        <OpenLink need={need} who={who} />
      </li>
    );
  }

  const isDirect = Boolean(directWith(about.channel));
  const members =
    channels.find(({ id }) => id === about.channel)?.members ?? [];
  const mine = person(team.me)?.name;
  return (
    <li ref={cardRef}>
      <Box className="need" mb="0">
        <Face id={about.who} />
        <div className="need-words">
          <Title as="h2" textSize="6" mb="0">
            {who}
            <Span className="is-quiet" textSize="7" textWeight="normal" ml="2">
              {kind} in {isDirect ? 'your messages' : nameOf(about.channel)},{' '}
              {timeIn(about.at, timeZone)}
            </Span>
          </Title>
          <Paragraph mt="1" mb="0">
            {withoutName(plain(about.text), mine)}
          </Paragraph>
          {(said || by) && (
            <Paragraph className="is-quiet" textSize="7" mt="1" mb="0">
              {said} {by && `Needed ${by}.`}
            </Paragraph>
          )}
          {isWriting ? (
            <div className="need-writing">
              <WritingBox
                to={who}
                people={people.filter(
                  ({ id }) => id !== team.me && members.includes(id)
                )}
                allowFiles={false}
                value={drafts[draft] ?? ''}
                onChange={text => setDraft(draft, text)}
                onSend={({ text }) => reply(text)}
              />
              <Flex alignItems="center" gap="2" mt="2">
                <Span className="is-quiet" textSize="7" flexGrow="1">
                  Goes to {nameOf(about.channel)}, as a reply
                </Span>
                <Button
                  size="small"
                  color="ghost"
                  onClick={() => {
                    setDraft(draft, '');
                    setIsWriting(false);
                  }}
                >
                  Cancel
                </Button>
              </Flex>
            </div>
          ) : (
            <Buttons mt="3" mb="0">
              {choices.map(({ label, says }) => (
                <Button
                  key={label}
                  size="small"
                  className="soft-choice"
                  onClick={() => reply(says)}
                >
                  {label}
                </Button>
              ))}
              <Button
                ref={wordsRef}
                size="small"
                onClick={() => {
                  setIsWriting(true);
                }}
              >
                <Icon name="pen" size="small" />
                <Span>In your words</Span>
              </Button>
              <OpenLink need={need} who={who} />
            </Buttons>
          )}
        </div>
      </Box>
    </li>
  );
}

/** That a call is on in a channel. It renders several times a second. */
function LiveNow({ channel }: { channel: string }) {
  const { script } = useTeam();
  const { isLive, seconds } = useCall();
  if (!isLive || script.call.channel !== channel) return null;
  return (
    <Span className="live-now" textSize="7">
      <Bars />
      <Span>
        Live: {script.call.title}
        <Span className="live-now-time">, {clockTime(seconds)}</Span>
      </Span>
    </Span>
  );
}

/** What went on without them, by channel, each note leading to its message. */
function CatchUp() {
  const team = useTeam();
  const { markRead } = useHumbrook();
  const channels = useChannels();
  const unread = useUnread();
  const timeZone = useMyTimeZone();
  const readRef = useRef<HTMLSpanElement>(null);
  const messages = team.getView().messages;
  const isRead = channels.every(({ id }) => !unread.has(id));

  const notRead = channels
    .filter(({ id }) => !directWith(id) && !jotReads(id))
    .map(({ name }) => name);

  return (
    <section aria-labelledby="catch-up">
      <Flex alignItems="center" gap="1.5">
        <span className="jot-mark">
          <JotMark />
        </span>
        <Title as="h2" id="catch-up" textSize="5" mb="0" flexGrow="1">
          While you were away
        </Title>
        {isRead ? (
          <span ref={readRef} tabIndex={-1}>
            <Span className="is-quiet" textSize="7">
              <Icon name="check" size="small" /> All read
            </Span>
          </span>
        ) : (
          <Button
            size="small"
            onClick={() => {
              // The time moves a second at a time, so what has just come can
              // be a moment past it.
              for (const { id } of channels)
                markRead(
                  id,
                  Math.max(
                    team.getTime(),
                    ...messages
                      .filter(({ channel }) => channel === id)
                      .map(({ at }) => at)
                  )
                );
              requestAnimationFrame(() => focusIfLost(readRef.current));
            }}
          >
            <Icon name="check" size="small" />
            <Span>Mark all read</Span>
          </Button>
        )}
      </Flex>
      <Paragraph className="is-quiet" textSize="7" mt="2" mb="2">
        Since yesterday at {timeIn(LEFT, timeZone)}. Jot is an AI, and its notes
        here were written in advance. It doesn’t read{' '}
        {either([...notRead, 'direct messages', 'private calls'])}.
      </Paragraph>
      {CATCH_UPS.filter(({ channel }) => jotReads(channel)).map(
        ({ channel: id, notes }) => {
          const channel = channels.find(one => one.id === id);
          if (!channel) return null;
          return (
            <div key={id} className="catch-up">
              <Flex alignItems="center" gap="2">
                <Icon
                  name={channel.icon}
                  size="small"
                  className="catch-up-icon"
                />
                <Title as="h3" textSize="6" mb="0" flexGrow="1">
                  {channel.name}
                </Title>
                <LiveNow channel={id} />
              </Flex>
              {notes.map(({ text, message: from }) => {
                const message = messages.find(one => one.id === from);
                if (!message) return null;
                const who = team.script.people.find(
                  one => one.id === message.who
                )?.first;
                return (
                  <Paragraph key={from} mt="1" mb="0">
                    {text}{' '}
                    <Link to={linkTo(message)} className="catch-up-from">
                      {who}, {timeIn(message.at, timeZone)}
                    </Link>
                  </Paragraph>
                );
              })}
            </div>
          );
        }
      )}
    </section>
  );
}

/** What waits on the visitor, then what went on without them. */
export function NeedsYou() {
  const needs = useNeeds();
  const knocks = useWaitingKnocks();
  const waiting = useWaiting();
  const about =
    waiting === 0
      ? 'Nothing waits on you.'
      : `${counted(waiting)} ${waiting === 1 ? 'thing waits' : 'things wait'} on you. The rest can wait.`;
  const answered = needs.filter(({ answer }) => answer !== undefined);
  // What was answered before the page opened isn't news.
  const [before] = useState(() => answered.map(({ message }) => message));

  return (
    <TeamPage icon="hand" name="Needs you" about={about} isTab>
      <Columns isDesktop gap="6">
        <Column>
          {waiting === 0 && (
            <EmptyState
              icon={<Icon name="mug-hot" size="large" />}
              title="That’s everything"
              titleAs="h2"
              description="Nobody is waiting for you. What the team did meanwhile is here too."
              mb="4"
            />
          )}
          <ul className="needs">
            {needs.map(need => (
              <NeedCard key={need.message} need={need} />
            ))}
            {/* Last, so one that comes moves no button from under a pointer, and
                stays clear of its card over the page. */}
            {knocks.map(knock => (
              <KnockNeed key={knock.id} knock={knock} />
            ))}
          </ul>
          <StatusRegion
            items={answered
              .filter(({ message }) => !before.includes(message))
              .map(({ message }) => ({ id: message }))}
            describe={() => about}
          />
        </Column>
        <Column sizeDesktop="two-fifths">
          <CatchUp />
        </Column>
      </Columns>
    </TeamPage>
  );
}
