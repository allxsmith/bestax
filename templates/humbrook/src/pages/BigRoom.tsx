import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Avatar,
  Button,
  Buttons,
  Icon,
  IconButton,
  Input,
  Panel,
  Paragraph,
  RadioCard,
  Radios,
  SegmentedControl,
  Span,
  StatusRegion,
  Strong,
  Tag,
  Title,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import {
  CallHead,
  CallStage,
  ReadOut,
  type Call,
  type Doing,
} from '../blocks/live-call';
import { focusIfLost } from '../blocks/lost-focus';
import { clockTime } from '../blocks/message-feed';
import {
  PauseTeam,
  PausedNotice,
  useCalls,
  useTeam,
  useTeamView,
  type TeamCall,
} from '../blocks/scripted-team';
import { Audience, Disc } from '../composites/Audience';
import { GroupList, GroupsAtWork, SplitForm } from '../composites/Groups';
import { RunningIt, handsUp, useIsAsked } from '../composites/RunningIt';
import { TeamPage } from '../composites/TeamPage';
import { TeamTile } from '../composites/TeamTile';
import { dayOf } from '../composites/days';
import { addressOf, useHumbrook } from '../composites/humbrook';
import { dayBeside, inCorrow, inSaltern, lengthOf } from '../composites/times';
import { keptBy } from '../composites/useAgenda';
import { useAct, useIsSplitting, useWaitsFor } from '../composites/useBigRoom';
import { useWidth } from '../composites/useWidth';
import { BIG, seatKey, startKey, type Planned } from '../data/agenda';
import { QUESTIONS, breakAt } from '../data/bigRoom';
import { DEALERS, isDealer } from '../data/dealers';
import { CORROW } from '../data/zones';
import { Words } from './CallPage';

type Seat = 'host' | 'audience';

const ORDER = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
/** How long Mabry waits on someone she has called on, in seconds. */
const HELD = 60;

/** Draws the team in their rooms, and a dealer by their initials. */
const drawWith = (names: Map<string, string>) => (id: string, doing: Doing) =>
  isDealer(id) ? (
    <span className="dealer-tile">
      <Avatar name={names.get(id)} size={96} />
    </span>
  ) : (
    <TeamTile who={id} doing={doing} />
  );

/** The room before someone has a place in it, whether it's open yet or not. */
function Lobby({
  plan,
  call,
  seat,
  onSeat,
  isSeated,
  onEnter,
}: {
  plan: Planned;
  call?: TeamCall;
  seat: Seat;
  onSeat: (seat: Seat) => void;
  /** Whether they have a chair, and the doors are still shut. */
  isSeated: boolean;
  onEnter: () => void;
}) {
  const team = useTeam();
  const { people } = useHumbrook();
  const today = dayOf(team.getTime(), CORROW);
  const isGreerBusy = useCalls().some(
    one =>
      one.isLive &&
      one.id !== BIG &&
      one.people.some(({ who, part }) => who === 'greer' && part === 'talking')
  );
  const nameOf = (id: string) => people.find(one => one.id === id)?.first;
  const waitsFor = useWaitsFor({ ...plan, who: ['mabry', 'joss'] });
  const onStage = call
    ? call.people
        .filter(({ who, part }) => part === 'talking' && who !== team.me)
        .map(({ who }) => who)
        .slice(0, 2)
    : ['mabry', 'joss'];
  const isGreerIn = call?.people.some(({ who }) => who === 'greer');
  const draw = drawWith(new Map(people.map(({ id, name }) => [id, name])));
  const length = lengthOf(plan.minutes);
  return (
    <TeamPage
      icon="users-rectangle"
      name={plan.title}
      about={
        call
          ? `Live now, ${clockTime(call.seconds)} of ${length}, in Dealers`
          : `${dayBeside(dayOf(plan.at, CORROW), today)} at ${inCorrow(plan.at)}, ${inSaltern(plan.at)} in Saltern Bay. ${length}, in Dealers`
      }
      backTo="/app/agenda"
    >
      <div className="big-lobby">
        <div className="big-lobby-side">
          <ul className="live-call-tiles" aria-label="On the stage">
            {onStage.map(who => (
              <li key={who} className="live-call-tile">
                <div className="live-call-person" aria-hidden="true">
                  {draw(who, 'rest')}
                </div>
                <span className="live-call-tag">{nameOf(who)}</span>
              </li>
            ))}
          </ul>
          {!isGreerIn && (
            <Paragraph className="is-quiet" textSize="7" mb="0">
              {isGreerBusy
                ? 'Greer comes along once the label call is over.'
                : 'Greer comes along too.'}
            </Paragraph>
          )}
          <Audience people={call?.people} />
        </div>
        <div className="big-lobby-side">
          <div>
            <Title as="h2" id="big-ways" textSize="4" mb="1">
              A big room, with a stage and an audience
            </Title>
            <Paragraph className="is-quiet" mb="0">
              Edda’s on the train, so you and Mabry are hosting.
            </Paragraph>
          </div>
          <Radios
            aria-labelledby="big-ways"
            className="live-call-cards"
            value={seat}
            onChange={next => onSeat(next as Seat)}
          >
            <RadioCard
              value="host"
              title={
                <>
                  <Icon name="star" size="small" />
                  Host it
                </>
              }
              description="You’re on the stage. You bring people up, mute, and split the room into groups."
            />
            <RadioCard
              value="audience"
              title={
                <>
                  <Icon name="chair" size="small" />
                  Sit in the audience
                </>
              }
              description="You watch, ask in writing or put your hand up. Mabry hosts."
            />
          </Radios>
          <Paragraph className="live-call-note is-boxed" mb="0">
            <Icon name="eye" size="small" />
            <span>
              Everyone in <Strong>Dealers</Strong> and the {DEALERS.length}{' '}
              guests can read what’s said on the stage.
            </span>
          </Paragraph>
          <Buttons mb="0">
            {!isSeated && (
              <Button
                color="primary"
                disabled={!call && waitsFor !== undefined && seat === 'host'}
                onClick={onEnter}
              >
                <Icon
                  name={seat === 'audience' ? 'chair' : 'door-open'}
                  size="small"
                />
                <Span>
                  {seat === 'audience'
                    ? 'Take a seat'
                    : call
                      ? 'Go on the stage'
                      : 'Start early'}
                </Span>
              </Button>
            )}
            <Button as={Link} to="/app/agenda" color="ghost">
              Back to the agenda
            </Button>
          </Buttons>
          {!call && (
            <Paragraph
              className="is-quiet"
              textSize="7"
              mb="0"
              aria-live="polite"
            >
              {waitsFor
                ? `The doors open as soon as ${nameOf(waitsFor)}’s other call is over.`
                : isSeated
                  ? `You have a seat. Stay on this page, and you’re in when the doors open at ${inCorrow(plan.at)}.`
                  : seat === 'host'
                    ? `It’s planned for ${inCorrow(plan.at)}. As a host, you can open the doors now.`
                    : `The doors open at ${inCorrow(plan.at)}. Mabry opens them if nobody has.`}
            </Paragraph>
          )}
        </div>
      </div>
    </TeamPage>
  );
}

/** The one line a host types to say something without leaving the hands. */
function SayBox({ call }: { call: TeamCall }) {
  const team = useTeam();
  const { drafts, setDraft } = useHumbrook();
  // The box beside the words has the same draft.
  const draft = `call-${call.id}`;
  const text = drafts[draft] ?? '';
  return (
    <form
      className="say-box"
      onSubmit={event => {
        event.preventDefault();
        if (!text.trim()) return;
        team.say(call.id, text.trim());
        setDraft(draft, '');
      }}
    >
      <Input
        aria-label="Type what you’d say"
        placeholder="Type what you’d say"
        autoComplete="off"
        value={text}
        onChange={event => setDraft(draft, event.target.value)}
      />
      <Button type="submit" color="primary">
        <Icon name="comment" size="small" />
        <Span>Say it</Span>
      </Button>
    </form>
  );
}

/** The first hand in line, on a screen with no room for them all. */
function FirstHand({ call }: { call: TeamCall }) {
  const { me } = useTeam();
  const act = useAct();
  const { people } = useHumbrook();
  const isAsked = useIsAsked(call);
  const cardRef = useRef<HTMLDivElement>(null);
  const first = handsUp(call).find(({ who }) => who !== me)?.who;
  if (!first) return null;
  const name = people.find(({ id }) => id === first)?.first;
  return (
    <div className="first-hand" ref={cardRef}>
      <Disc id={first} />
      <div>
        <Strong>{name}’s hand is up</Strong>
        <Paragraph textSize="7" mb="0">
          {QUESTIONS[first]?.asks}
        </Paragraph>
      </div>
      {isAsked(first) ? (
        <Span textSize="7">Asked up</Span>
      ) : (
        <Button
          size="small"
          color="primary"
          onClick={() => {
            act({ does: 'up', who: first });
            requestAnimationFrame(() =>
              focusIfLost(
                cardRef.current?.closest('.big-room')?.querySelector('h1')
              )
            );
          }}
        >
          Bring up<Span visibility="sr-only"> {name}</Span>
        </Button>
      )}
    </div>
  );
}

type Side = 'run' | 'words' | 'groups';
const SIDES: [Side, string][] = [
  ['run', 'Running it'],
  ['words', 'Words so far'],
  ['groups', 'Groups'],
];

function Room({
  call,
  seat,
  onSeat,
}: {
  call: TeamCall;
  seat: Seat;
  onSeat: (seat: Seat) => void;
}) {
  const navigate = useNavigate();
  const team = useTeam();
  const { me } = team;
  const { people } = useHumbrook();
  const width = useWidth();
  const isPhone = width === 'phone';
  const isWide = width === 'wide';
  const isHost = seat === 'host';
  const mine = call.people.find(({ who }) => who === me);
  const isTalking = mine?.part === 'talking';
  const [hasCaptions, setHasCaptions] = useState(true);
  const [side, setSide] = useState<Side>('run');
  // What covers the stage, where there's no room beside it.
  const [over, setOver] = useState<'run' | 'words'>();
  const [isSplitting, setIsSplitting] = useState(false);
  const headRef = useRef<HTMLDivElement>(null);
  const pause = breakAt(call, call.seconds);
  const isAway = pause !== undefined;
  const isOff = useIsSplitting(call);
  useEffect(
    () => focusIfLost(headRef.current?.querySelector('h1')),
    [seat, isTalking, isAway, isOff]
  );

  const line = handsUp(call);
  const hands = line.filter(({ who }) => who !== me);
  const isHandUp = mine?.handAt !== undefined;
  const nth = line.findIndex(({ who }) => who === me);
  const called = call.lines.findLast(({ id }) => id === `${BIG}:hand-${me}`);
  const isCalled =
    !isHost &&
    !isTalking &&
    called !== undefined &&
    call.seconds - called.from < HELD;

  const draw = drawWith(new Map(people.map(({ id, name }) => [id, name])));
  const pictured = people.map(person => ({
    ...person,
    picture: person.picture ?? <Avatar name={person.name} size={24} />,
  }));
  const last =
    call.lines.find(({ id }) => id === call.speaking?.line) ??
    call.lines.at(-1);
  // The stage has whoever talks. Everyone else is in the audience under it.
  const view: Call = {
    title: call.title ?? '',
    minutes: call.minutes,
    seconds: call.seconds,
    people: call.people.filter(({ part }) => part === 'talking'),
    speaking: call.speaking,
    caption: last && { who: last.who, text: last.heard },
  };
  const back = addressOf(call.channel);
  const role = isHost ? 'Host' : isTalking ? 'On stage' : 'Audience';
  const head = (
    <CallHead
      call={view}
      titleRef={headRef}
      place={
        <>
          <Icon name="shop" size="small" /> Dealers
        </>
      }
      readers="Dealers and guests can read it"
      start={
        isPhone && (
          <IconButton
            as={Link}
            to={back}
            color="ghost"
            icon={<Icon name="chevron-down" />}
            aria-label="Back to the feed"
          />
        )
      }
      end={
        <>
          <Tag className="big-role" isRounded>
            <Icon name={isHost ? 'star' : 'chair'} size="small" />
            <span>
              {!isWide
                ? role
                : isHost
                  ? 'You’re a host'
                  : isTalking
                    ? 'You’re on the stage'
                    : 'You’re in the audience'}
            </span>
          </Tag>
          <PauseTeam className="conversation-pause" />
          {!isPhone && (
            <Button as={Link} to={back} size="small">
              <Icon name="compress" size="small" />
              <span>Back to the feed</span>
            </Button>
          )}
        </>
      }
    />
  );
  const readOut = (
    <ReadOut people={people} said={call.lines.filter(({ isOver }) => isOver)} />
  );

  if (pause && isHost)
    return (
      <div className="live-call big-room">
        {head}
        {readOut}
        <div className="groups-room">
          <PausedNotice mb="4" />
          <GroupsAtWork call={call} />
        </div>
      </div>
    );

  const words = (
    <Words call={call} isTalking={isTalking} takesFocus={!isWide} />
  );
  const sit = isHost ? (
    <Button
      aria-label="Sit in the audience"
      size={isPhone ? 'small' : undefined}
      onClick={() => {
        setOver(undefined);
        onSeat('audience');
      }}
    >
      <Icon name="chair" size="small" />
      <span>{isWide || isPhone ? 'Sit in the audience' : 'Audience'}</span>
    </Button>
  ) : (
    <Button
      onClick={() => {
        setOver(undefined);
        onSeat('host');
      }}
    >
      <Icon name="star" size="small" />
      <span>{isPhone ? 'Host' : 'Back to hosting'}</span>
    </Button>
  );
  const beside = (children: ReactNode) => (
    <Panel
      as="aside"
      className="call-words big-side"
      aria-label="Running the room"
      mb="0"
    >
      {children}
    </Panel>
  );

  let panel = words;
  if (isHost && isWide)
    panel = beside(
      <>
        <div className="call-words-head">
          <SegmentedControl
            size="small"
            className="live-call-segments"
            color="primary"
            aria-label="What shows beside the stage"
            value={side}
            onChange={next => setSide(next as Side)}
            mb="0"
          >
            {SIDES.map(([value, name]) => (
              <SegmentedControl.Segment key={value} value={value}>
                {name}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
        </div>
        {side === 'run' && <RunningIt call={call} />}
        {side === 'words' && words}
        {side === 'groups' && (
          <div className="running">
            <section aria-labelledby="running-groups">
              <Title as="h2" id="running-groups" textSize="6" mb="2">
                If you split the room
              </Title>
              <GroupList count={3} />
              <Paragraph className="is-quiet" textSize="7" mt="2" mb="0">
                You pick how many groups, and for how long. What’s said in one
                stays in it.
              </Paragraph>
            </section>
          </div>
        )}
      </>
    );
  else if (isHost && over === 'run')
    panel = beside(
      <>
        <RunningIt call={call} />
        {isPhone && <div className="running">{sit}</div>}
      </>
    );

  return (
    <div className="live-call big-room">
      {head}
      <div className="call-room">
        {/* Out of the page while a panel covers it, as in any other call. */}
        {(isWide || !over) && (
          <div className="big-stage">
            <PausedNotice mb="0" />
            {pause ? (
              <div className="groups-away">
                <Icon name="people-group" size="large" />
                <Title as="h2" textSize="5" mb="1">
                  The room is in groups
                </Title>
                <Paragraph mb="0">
                  Everyone is back on the stage in{' '}
                  {clockTime(Math.max(0, pause.to - call.seconds))}.
                </Paragraph>
              </div>
            ) : (
              <>
                <CallStage
                  call={view}
                  people={pictured}
                  you={me}
                  renderPerson={draw}
                  hasCaptions={hasCaptions}
                  isCompact={isPhone}
                />
                {isCalled && (
                  <div className="first-hand">
                    <Disc id="mabry" />
                    <div>
                      <Strong>Mabry can see your hand</Strong>
                      <Paragraph textSize="7" mb="0">
                        Come up when you’re ready. You get a tile, and what you
                        type is said.
                      </Paragraph>
                    </div>
                    <Button
                      size="small"
                      color="primary"
                      onClick={() => team.setPart(call.id, 'talking')}
                    >
                      Go up
                    </Button>
                  </div>
                )}
                {isHost && !isWide && <FirstHand call={call} />}
                <Audience people={call.people} />
              </>
            )}
          </div>
        )}
        {(isWide || over) && panel}
      </div>
      {readOut}
      <div className="live-call-controls">
        {isHost && isWide && side !== 'words' && <SayBox call={call} />}
        <div className="live-call-actions">
          {isHost && !isWide && (
            <ToggleButton
              color="primary"
              pressed={over === 'run'}
              onPressedChange={isOn => setOver(isOn ? 'run' : undefined)}
            >
              <Icon name="hand" size="small" />
              <span>{hands.length ? `Hands ${hands.length}` : 'Hands'}</span>
            </ToggleButton>
          )}
          {!isHost && !isTalking && (
            <ToggleButton
              color="primary"
              pressed={isHandUp}
              onPressedChange={isUp => team.setHand(isUp, call.id)}
            >
              <Icon name="hand" size="small" />
              <span>
                {isPhone
                  ? 'Hand'
                  : isHandUp
                    ? `${isWide ? 'Your hand is' : 'Hand'} up, ${ORDER[nth] ?? 'last'} in line`
                    : 'Raise hand'}
              </span>
            </ToggleButton>
          )}
          {!isHost && isTalking && (
            <Button onClick={() => team.setPart(call.id, 'listening')}>
              <Icon name="arrow-down" size="small" />
              <span>{isPhone ? 'Sit down' : 'Back to your seat'}</span>
            </Button>
          )}
          {!isWide && (
            <ToggleButton
              color="primary"
              pressed={over === 'words'}
              onPressedChange={isOn => setOver(isOn ? 'words' : undefined)}
            >
              <Icon name={isTalking ? 'keyboard' : 'comment'} size="small" />
              <span>{isTalking ? 'Say' : 'Ask'}</span>
            </ToggleButton>
          )}
          {isHost && (
            <Button disabled={isOff} onClick={() => setIsSplitting(true)}>
              <Icon name="people-group" size="small" />
              <span>
                {isOff
                  ? isPhone
                    ? 'Off soon'
                    : 'Off to groups soon'
                  : isWide
                    ? 'Split into groups'
                    : 'Groups'}
              </span>
            </Button>
          )}
          <ToggleButton
            color="primary"
            pressed={hasCaptions}
            onPressedChange={setHasCaptions}
          >
            <Icon name="closed-captioning" size="small" />
            <span>Captions</span>
          </ToggleButton>
          {!(isHost && isPhone) && sit}
          <Button
            color="danger"
            onClick={() => {
              // The team reads along with a call in its channel.
              team.setPart(call.id, 'reading');
              void navigate(back);
            }}
          >
            <Icon name="arrow-right-from-bracket" size="small" />
            <span>Leave</span>
          </Button>
        </div>
      </div>
      <StatusRegion
        items={[
          ...(isHost ? hands.map(({ who }) => ({ id: who })) : []),
          ...(isCalled ? [{ id: me }] : []),
        ]}
        describe={({ id }) =>
          id === me
            ? 'Mabry can see your hand. You can go up on the stage.'
            : `${people.find(person => person.id === id)?.first}’s hand is up. ${QUESTIONS[id]?.asks ?? ''}`
        }
      />
      {isSplitting && (
        <SplitForm
          isGreerIn={call.people.some(({ who }) => who === 'greer')}
          onClose={() => setIsSplitting(false)}
        />
      )}
    </div>
  );
}

/** The big room, from its lobby to its stage. */
export function BigRoom({ plan, call }: { plan: Planned; call?: TeamCall }) {
  const team = useTeam();
  const { kept } = useTeamView();
  const held = keptBy(kept, seatKey(BIG)) as Seat | undefined;
  const [picked, setPicked] = useState<Seat>(held ?? 'host');
  // The place they take as the doors open, if they wait for that here.
  const [waiting, setWaiting] = useState<Seat>();
  const isOpen = call !== undefined;
  const part = call?.people.find(({ who }) => who === team.me)?.part;

  const sit = (seat: Seat) => {
    team.keep(seatKey(BIG), seat);
    team.setPart(BIG, seat === 'host' ? 'talking' : 'listening');
  };
  useEffect(() => {
    if (!isOpen || !waiting) return;
    team.setPart(BIG, waiting === 'host' ? 'talking' : 'listening');
  }, [isOpen, waiting, team]);

  if (call && (part === 'talking' || part === 'listening'))
    return <Room call={call} seat={held ?? 'audience'} onSeat={sit} />;
  return (
    <Lobby
      plan={plan}
      call={call}
      seat={picked}
      onSeat={next => {
        setPicked(next);
        setWaiting(undefined);
      }}
      isSeated={waiting === 'audience'}
      onEnter={() => {
        if (call) {
          sit(picked);
          return;
        }
        team.keep(seatKey(BIG), picked);
        if (picked === 'host') team.keep(startKey(BIG), true);
        setWaiting(picked);
      }}
    />
  );
}
