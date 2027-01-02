import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router';
import {
  Button,
  Dropdown,
  EmptyState,
  Flex,
  Icon,
  IconButton,
  Paragraph,
  Sidebar,
  Span,
  Splitter,
  Title,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import { PersonPicture } from '../blocks/channel-list';
import { focusIfLost } from '../blocks/lost-focus';
import {
  CallStrip,
  MessageFeed,
  WritingBox,
  type FeedCall,
  type FeedPlace,
  type MessageFeedProps,
} from '../blocks/message-feed';
import {
  PauseTeam,
  PausedNotice,
  timeIn,
  useMyTimeZone,
  useTeam,
  useTeamTime,
  useTeamView,
} from '../blocks/scripted-team';
import { DayPicker } from '../composites/DayPicker';
import {
  CallFaces,
  CallOutcome,
  ToTheRecord,
  talkersIn,
} from '../composites/CallOutcome';
import { PeopleColumn } from '../composites/PeopleColumn';
import { RepliesColumn } from '../composites/RepliesColumn';
import { dayOf, longDay } from '../composites/days';
import { LabelsDrawing } from '../composites/drawings';
import { SentPicture } from '../composites/SentPicture';
import { UnderMessage } from '../composites/UnderMessage';
import { KnockSlips } from '../composites/KnockSlips';
import { useFeedCalls } from '../composites/calls';
import { addressOf, callAddress, useHumbrook } from '../composites/humbrook';
import { useAbout } from '../composites/useConversations';
import { useColumnBox } from '../composites/useColumnBox';
import { useFeedPlace } from '../composites/useFeedPlace';
import { useWidth } from '../composites/useWidth';
import { directId, directWith } from '../data/direct';
import { savePanes, savedPanes } from '../data/keep';
import { LAST_LOOK } from '../data/script';

/** The feed of a channel, with the calls it held. */
function FeedWithCalls({
  channel,
  ...props
}: MessageFeedProps & { channel: string }) {
  return (
    <MessageFeed
      {...props}
      calls={useFeedCalls(channel)}
      callActions={(call: FeedCall) => <ToTheCall call={call} />}
      callSummary={call => <CallOutcome call={call} />}
      callPicture={call => <CallFaces who={talkersIn(call)} />}
      renderShare={() => <LabelsDrawing />}
    />
  );
}

/** The way into a live call, back to it for someone in it, or to its record. */
function ToTheCall({ call }: { call: FeedCall }) {
  const { me } = useTeam();
  if (!call.isLive) return <ToTheRecord call={call} />;
  if (!call.id) return null;
  const isIn = call.people.some(
    ({ who, part }) => who === me && part !== 'reading'
  );
  return (
    <Button as={Link} to={callAddress(call.id)} color="primary" size="small">
      <Icon name="phone" size="small" />
      <span>{isIn ? 'Back to the call' : 'Go to the call'}</span>
    </Button>
  );
}

function LiveCall({ channel }: { channel: string }) {
  const call = useFeedCalls(channel).findLast(one => one.isLive && one.canRead);
  return call && <CallStrip call={call} actions={<ToTheCall call={call} />} />;
}

/** What someone is doing, and the time there when it isn't the time here. */
function PersonLine({ id }: { id: string }) {
  const { script } = useTeam();
  const { people } = useTeamView();
  const time = useTeamTime();
  const mine = useMyTimeZone();
  const about = useAbout();
  const person = people.find(one => one.id === id);
  const zone = script.places.find(
    place => place.id === person?.place
  )?.timeZone;
  return (
    <>
      {about(id)}. {person?.now}.
      {zone && zone !== mine && ` ${timeIn(time, zone)} there.`}
    </>
  );
}

function Conversation({ id, thread }: { id: string; thread?: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [search] = useSearchParams();
  const width = useWidth();
  const userId = useSession()?.user.id ?? '';
  const team = useTeam();
  const { me } = team;
  const view = useTeamView();
  const timeZone = useMyTimeZone();
  const {
    people,
    person,
    picture,
    reads,
    markRead,
    drafts,
    setDraft,
    isPickingDay,
    setIsPickingDay,
    knockOn,
  } = useHumbrook();
  const channel = view.channels.find(one => one.id === id)!;
  const other = directWith(id);
  const base = addressOf(id);

  const messages = useMemo(
    () => view.messages.filter(message => message.channel === id),
    [view.messages, id]
  );
  const topic = messages.find(message => message.id === thread);
  const hasPeople = !topic && !other && search.has('people');

  // Where the line over what is new goes: where they had read to as they came,
  // if anything had been said since.
  const [readUpTo] = useState(() => {
    const read = reads[id] ?? LAST_LOOK;
    return messages.some(
      ({ at, who, thread }) => !thread && who !== me && at > read
    )
      ? read
      : undefined;
  });
  const newest = messages.findLast(message => !message.thread)?.at;
  useEffect(() => {
    if (newest) markRead(id, newest);
  }, [id, newest, markRead]);

  const days = useMemo(
    () =>
      new Set(
        messages
          .filter(({ thread }) => !thread)
          .map(({ at }) => dayOf(at, timeZone))
      ),
    [messages, timeZone]
  );
  // A day, a message or something said that the address names, again each
  // time it's asked for.
  const asked = search.get('day');
  // Anything but a day with messages here is left alone.
  const day = asked && days.has(asked) ? asked : undefined;
  const message = search.get('message');
  const line = search.get('line');
  const goTo = useMemo<FeedPlace | undefined>(() => {
    if (message) return { message };
    if (line) return { line };
    return day ? { day } : undefined;
    // The key changes when the same place is asked for twice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, line, message, location.key]);
  const today = dayOf(team.getTime(), timeZone);

  const headRef = useRef<HTMLDivElement>(null);
  const heading = () => headRef.current?.querySelector('h1') ?? null;
  const boxRef = useRef<HTMLDivElement>(null);
  // What opened the column beside the feed takes the focus back.
  const openerRef = useRef<Element | null>(null);
  const state = location.state as {
    isWriting?: boolean;
    isLatest?: boolean;
  } | null;
  const isWriting = Boolean(state?.isWriting);
  useEffect(() => {
    if (isWriting) boxRef.current?.querySelector('textarea')?.focus();
    else focusIfLost(heading());
  }, [isWriting]);

  // Safari leaves the focus where it was when a button is clicked.
  const clickedRef = useRef<Element | null>(null);
  const open = (to: string) => {
    openerRef.current = clickedRef.current;
    void navigate(to);
  };
  const close = () => void navigate(base);
  const hasColumn = Boolean(topic) || hasPeople;
  const hadColumnRef = useRef(hasColumn);
  useEffect(() => {
    if (hadColumnRef.current && !hasColumn) {
      const opener = openerRef.current;
      openerRef.current = null;
      focusIfLost(
        opener instanceof HTMLElement && opener.isConnected ? opener : heading()
      );
    }
    hadColumnRef.current = hasColumn;
  }, [hasColumn]);

  // "Latest" comes back here to start the feed again, which is at its end.
  const [latest, setLatest] = useState('');
  if (state?.isLatest && latest !== location.key) setLatest(location.key);
  const [panes, setPanes] = useState(() => savedPanes(userId));

  const shared: MessageFeedProps = {
    messages,
    people,
    you: me,
    timeZone,
    onReact: team.react,
    onEdit: team.edit,
    renderPicture: picture => <SentPicture {...picture} />,
    renderUnder: ({ id }) => <UnderMessage id={id} />,
  };
  const members = people.filter(
    one => one.id !== me && channel.members.includes(one.id)
  );

  const column: ReactNode = topic ? (
    <RepliesColumn
      key={topic.id}
      topic={topic}
      channel={channel}
      feed={{ ...shared, goTo: message ? goTo : undefined }}
      members={members}
      onClose={close}
      takesFocus={!message && location.key !== 'default'}
    />
  ) : hasPeople ? (
    <PeopleColumn channel={channel} onClose={close} />
  ) : null;

  const { box: columnBox, hold: holdColumn } = useColumnBox();
  const { box: feedBox, openCalls, onCallToggle } = useFeedPlace();

  // On a phone the column covers the conversation, which stays where it was
  // underneath, out of reach.
  const isCovered = Boolean(column) && width === 'phone';
  // A channel's name has little room there, so two of its buttons share one.
  const hasMenu = width === 'phone' && !other;

  const talk = (
    <div
      className="conversation"
      inert={isCovered}
      onClickCapture={({ target }) => {
        // The menu folds its items away, so its own button stands for them.
        const at = target as Element;
        clickedRef.current =
          at.closest('.conversation-more')?.querySelector('button') ??
          at.closest('a, button');
      }}
    >
      <Flex
        as="header"
        className="conversation-head"
        alignItems="center"
        gap="2"
      >
        {width === 'phone' && (
          <IconButton
            as={Link}
            to="/app"
            color="ghost"
            icon={<Icon name="chevron-left" />}
            aria-label="Back to the list"
          />
        )}
        {other ? (
          <PersonPicture
            size={36}
            person={{
              name: channel.name,
              state: view.people.find(one => one.id === other)?.state ?? 'away',
              picture: picture(other),
            }}
          />
        ) : (
          <span className="conversation-icon" aria-hidden="true">
            <Icon name={channel.icon} />
          </span>
        )}
        <div className="conversation-name" ref={headRef}>
          <Title as="h1" tabIndex={-1} textSize="5" mb="0">
            {channel.name}
          </Title>
          <Paragraph textSize="7" className="is-quiet" mb="0">
            {other ? <PersonLine id={other} /> : channel.about}
          </Paragraph>
        </div>
        {other && (
          <Button
            size="small"
            className="conversation-pause"
            onClick={() => knockOn(other)}
          >
            <Icon name="phone" size="small" />
            <span>Call</span>
          </Button>
        )}
        <PauseTeam className="conversation-pause" />
        <DayPicker
          days={days}
          today={today}
          picked={day}
          isOpen={isPickingDay}
          onOpenChange={setIsPickingDay}
          isOverPage={hasMenu}
          onPick={next => {
            setIsPickingDay(false);
            // The calendar hands the focus back first, then the day takes it.
            setTimeout(() => void navigate(`${base}?day=${next}`));
          }}
        />
        {hasMenu && (
          <Dropdown
            label="More"
            icon={<Icon name="ellipsis" />}
            className="conversation-more"
            right
          >
            {/* The menu hands the focus back as it closes, then these take it. */}
            <Dropdown.Item
              as="button"
              onClick={() => setTimeout(() => setIsPickingDay(true))}
            >
              <Icon name="calendar-day" size="small" mr="2" />
              Jump to a day
            </Dropdown.Item>
            <Dropdown.Item
              as="button"
              onClick={() => setTimeout(() => open(`${base}?people=1`))}
            >
              <Icon name="user-group" size="small" mr="2" />
              People in this channel
            </Dropdown.Item>
          </Dropdown>
        )}
        {!other && !hasMenu && (
          <IconButton
            color="ghost"
            icon={<Icon name="user-group" />}
            aria-label="People in this channel"
            aria-pressed={hasPeople}
            onClick={() => (hasPeople ? close() : open(`${base}?people=1`))}
          />
        )}
      </Flex>
      <LiveCall channel={id} />
      {day && (
        <Flex className="conversation-day" alignItems="center" gap="2">
          <Icon name="calendar-day" size="small" />
          <Span flexGrow="1">{longDay(day)}</Span>
          <Button
            size="small"
            onClick={() => {
              void navigate(base, { state: { isLatest: true } });
              heading()?.focus();
            }}
          >
            <Span>Latest</Span>
            <Icon name="arrow-down" size="small" />
          </Button>
        </Flex>
      )}
      <div className="conversation-feed" {...feedBox}>
        <FeedWithCalls
          key={latest}
          channel={id}
          openCalls={openCalls}
          onCallToggle={onCallToggle}
          {...shared}
          label={other ? `Messages with ${channel.name}` : channel.name}
          readUpTo={readUpTo}
          typing={view.typing
            .filter(one => one.channel === id && one.who !== me)
            .map(({ who }) => who)}
          goTo={topic ? undefined : goTo}
          onOpenThread={to => open(`${base}/${encodeURIComponent(to)}`)}
          intro={
            <div className="conversation-start">
              {other ? (
                <span className="you-face" aria-hidden="true">
                  {picture(other)}
                </span>
              ) : (
                <span className="conversation-icon" aria-hidden="true">
                  <Icon name={channel.icon} />
                </span>
              )}
              <Paragraph textWeight="semibold" textSize="5" mb="0">
                {channel.name}
              </Paragraph>
              <Paragraph className="is-quiet" mb="0">
                {other
                  ? `The start of your messages with ${person(other)?.first}. Only the two of you can read them.`
                  : `The start of ${channel.name}.`}
              </Paragraph>
            </div>
          }
        />
      </div>
      <div className="conversation-write" ref={boxRef}>
        <PausedNotice mb="2" />
        {other && <KnockSlips with={other} />}
        <WritingBox
          to={other ? (person(other)?.first ?? channel.name) : channel.name}
          people={members}
          allowFiles={false}
          value={drafts[id] ?? ''}
          onChange={text => {
            setDraft(id, text);
            team.setTyping(id, text !== '');
          }}
          onSend={({ text }) => {
            team.post(id, text);
            // The feed goes to its end for what you send, and so does the day.
            if (day || line || message) void navigate(base, { replace: true });
          }}
        />
      </div>
    </div>
  );

  return (
    <>
      <Splitter
        className="panes"
        mb="0"
        sizes={panes}
        onSizesChange={next => {
          // With the column closed there's one pane, and nothing to keep.
          if (next.length !== 2) return;
          setPanes(next);
          savePanes(userId, next);
        }}
      >
        <Splitter.Pane label="Conversation" minSize="22rem">
          {talk}
        </Splitter.Pane>
        {column && width === 'wide' && (
          <Splitter.Pane label={topic ? 'Replies' : 'People'} minSize="17rem">
            <div className="conversation" ref={holdColumn} />
          </Splitter.Pane>
        )}
      </Splitter>
      {isCovered && (
        <div className="conversation conversation-over" ref={holdColumn} />
      )}
      {width === 'tablet' && (
        <Sidebar
          position="right"
          width="24rem"
          isOpen={Boolean(column)}
          onClose={close}
          aria-label={topic ? 'Replies' : 'People in this channel'}
        >
          <div className="conversation" ref={holdColumn} />
        </Sidebar>
      )}
      {createPortal(column, columnBox)}
    </>
  );
}

export function ChannelPage() {
  const { channel = '', thread } = useParams();
  const isHere = useTeamView().channels.some(({ id }) => id === channel);
  // One a visitor made goes as the day starts again, in this window or another.
  const [wasHere, setWasHere] = useState('');
  if (isHere && wasHere !== channel) setWasHere(channel);
  if (!isHere)
    return wasHere === channel ? (
      <Navigate to="/app" replace />
    ) : (
      <EmptyState
        className="no-channel"
        icon="hashtag"
        title="No channel has this address"
        titleAs="h1"
        description="It may have gone as the day started again, or the address is mistyped."
      >
        <Button as={Link} to="/app" color="primary">
          Back to the channels
        </Button>
      </EmptyState>
    );
  // Each conversation is a page of its own, with its own place in the feed.
  return <Conversation key={channel} id={channel} thread={thread} />;
}

export function DirectPage() {
  const { person = '', thread } = useParams();
  const id = directId(person);
  return <Conversation key={id} id={id} thread={thread} />;
}
