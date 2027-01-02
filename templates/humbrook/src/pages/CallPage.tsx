import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  Button,
  EmptyState,
  Icon,
  IconButton,
  Modal,
  Panel,
  Paragraph,
  Span,
  Strong,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import { Composer } from '@allxsmith/bestax-ai';
import { useSession } from '../blocks/auth-kit';
import {
  BackdropPicker,
  CallControls,
  CallHead,
  CallLobby,
  CallStage,
  ReadOut,
  type Call,
  type Doing,
  type Part,
} from '../blocks/live-call';
import { focusIfLost } from '../blocks/lost-focus';
import { MessageFeed, clockTime } from '../blocks/message-feed';
import {
  PauseTeam,
  PausedNotice,
  useCalls,
  useMyTimeZone,
  useTeam,
  useTeamView,
  type TeamCall,
} from '../blocks/scripted-team';
import { TeamTile } from '../composites/TeamTile';
import { feedCall } from '../composites/calls';
import { LabelsDrawing } from '../composites/drawings';
import { addressOf, useHumbrook } from '../composites/humbrook';
import { useWidth } from '../composites/useWidth';
import { savedBackdrop, saveBackdrop } from '../data/backdrop';
import { directWith } from '../data/direct';

/** What was said and typed in the call, and the box to add to it. */
function Words({
  call,
  isTalking,
  takesFocus,
}: {
  call: TeamCall;
  isTalking: boolean;
  takesFocus: boolean;
}) {
  const team = useTeam();
  const { messages } = useTeamView();
  const { people, drafts, setDraft } = useHumbrook();
  const timeZone = useMyTimeZone();
  // Kept with the other drafts, for when the box is closed and opened again.
  const draft = `call-${call.id}`;
  const boxRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (takesFocus) boxRef.current?.focus();
  }, [takesFocus]);
  const asks = isTalking ? 'Type what you’d say' : 'Ask something in the call';
  return (
    <Panel as="aside" className="call-words" aria-label="Words so far" mb="0">
      <div className="call-words-head">
        <Strong>Words so far</Strong>
        <Span textSize="7">
          {call.isPrivate && <Icon name="lock" size="small" />}{' '}
          {call.isPrivate ? 'Private' : 'Shared with the channel'}
        </Span>
      </div>
      <div className="call-words-feed">
        <MessageFeed
          isCallOnly
          label="Words so far"
          messages={messages.filter(message => message.call === call.id)}
          people={people}
          you={team.me}
          timeZone={timeZone}
          call={feedCall(call, call.channel)}
          onReact={team.react}
          renderShare={() => <LabelsDrawing />}
        />
      </div>
      <div className="call-words-box">
        <PausedNotice mb="2" />
        <Composer
          ref={boxRef}
          value={drafts[draft] ?? ''}
          onChange={text => setDraft(draft, text)}
          allowFiles={false}
          placeholder={asks}
          aria-label={asks}
          labels={{ send: isTalking ? 'Say it' : 'Send the question' }}
          onSubmit={({ text: words }) => {
            if (isTalking) team.say(call.id, words);
            else team.post(call.channel, words);
          }}
          toolbar={
            <Span textSize="7" className="is-quiet">
              <Icon
                name={isTalking ? 'microphone-slash' : 'comment'}
                size="small"
                mr="1"
              />
              {isTalking
                ? 'Your microphone stays off'
                : 'Someone in it may answer out loud'}
            </Span>
          }
        />
      </div>
    </Panel>
  );
}

/** Whoever was in a call, in their rooms, over the words that say it's shut. */
const Faces = ({ who }: { who: string[] }) => (
  <div className="call-over-faces" aria-hidden="true">
    {who.slice(0, 5).map(id => (
      <span key={id}>
        <TeamTile who={id} />
      </span>
    ))}
  </div>
);

function InCall({ call }: { call: TeamCall }) {
  const navigate = useNavigate();
  const team = useTeam();
  const { me } = team;
  const { channels } = useTeamView();
  const { people } = useHumbrook();
  const width = useWidth();
  const userId = useSession()?.user.id ?? '';
  const channel = channels.find(({ id }) => id === call.channel);
  const back = addressOf(call.channel);
  const mine = call.people.find(({ who }) => who === me);
  const part = mine?.part ?? 'reading';
  // Whoever talks or listens is in it already, in a knock's call from its start.
  const [hasJoined, setHasJoined] = useState(
    mine !== undefined && part !== 'reading'
  );
  const [hasCaptions, setHasCaptions] = useState(true);
  const [isWriting, setIsWriting] = useState(false);
  const [isDressing, setIsDressing] = useState(false);
  const [backdrop, setBackdrop] = useState(() => savedBackdrop(userId));
  const headRef = useRef<HTMLDivElement>(null);
  const heading = () => headRef.current?.querySelector('h1');
  useEffect(() => focusIfLost(heading()), [hasJoined, call.isLive]);

  const dress = (color: string | undefined) => {
    setBackdrop(color);
    saveBackdrop(userId, color);
  };
  const leave = () => {
    // The channel reads along with its own call, and a call of two ends.
    team.setPart(call.id, call.isKnock ? null : 'reading');
    void navigate(back);
  };
  const speakingLine = call.lines.find(({ id }) => id === call.speaking?.line);
  const last = speakingLine ?? call.lines.at(-1);
  const view: Call = {
    title: call.title ?? 'Private call',
    minutes: call.minutes,
    seconds: call.seconds,
    isPrivate: call.isPrivate,
    people: call.people,
    speaking: call.speaking,
    sharing: call.sharing,
    caption: last && { who: last.who, text: last.heard },
  };
  const other = directWith(call.channel);
  const readers = call.isPrivate
    ? 'Only the two of you can read it'
    : `Everyone in ${channel?.name} can read it`;
  const draw = (id: string, doing: Doing) => (
    <TeamTile
      who={id}
      doing={doing}
      backdrop={id === me ? backdrop : undefined}
    />
  );
  const backdrops = (
    <BackdropPicker
      value={backdrop}
      onChange={dress}
      room={<TeamTile who={me} />}
    />
  );
  const isPhone = width === 'phone';
  const head = (
    <CallHead
      call={view}
      titleRef={headRef}
      place={
        <>
          <Icon name={channel?.icon ?? 'user'} size="small" />{' '}
          {other ? `You and ${channel?.name}` : channel?.name}
        </>
      }
      readers={readers}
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

  if (!call.isLive)
    return (
      <div className="live-call">
        {head}
        <div className="call-over">
          <Faces
            who={call.members.filter(
              who => call.isPrivate || call.lines.some(line => line.who === who)
            )}
          />
          <EmptyState
            title="The call is over"
            description={`It took ${clockTime(call.seconds)}. What was said is in ${other ? `your messages with ${channel?.name}` : channel?.name}.`}
          >
            <Button as={Link} to={back} color="primary">
              Read it there
            </Button>
          </EmptyState>
        </div>
      </div>
    );

  if (!hasJoined)
    return (
      <div className="live-call">
        {head}
        <CallLobby
          call={view}
          people={people}
          you={me}
          tile={draw(me, 'rest')}
          readers={
            call.isPrivate ? (
              'Only the people in it can read what is said, now or later.'
            ) : (
              <>
                All {channel?.members.length} people in{' '}
                <Strong>{channel?.name}</Strong> can read what is said, now or
                later.
              </>
            )
          }
          onJoin={next => {
            team.setPart(call.id, next);
            // Reading along is done in the channel, where the words are.
            if (next === 'reading') void navigate(back);
            else setHasJoined(true);
          }}
          onLeave={() => void navigate(back)}
        >
          {backdrops}
        </CallLobby>
      </div>
    );

  const isTalking = part === 'talking';
  const isWide = width === 'wide';
  return (
    <div className="live-call">
      {head}
      <div className="call-room">
        {/* Out of the page while the words cover it, so nothing behind them
            takes the focus. */}
        {(isWide || !isWriting) && (
          <CallStage
            call={view}
            people={people}
            you={me}
            renderPerson={draw}
            renderShare={() => <LabelsDrawing />}
            hasCaptions={hasCaptions}
            isCompact={isPhone}
          />
        )}
        {(isWide || isWriting) && (
          <Words call={call} isTalking={isTalking} takesFocus={!isWide} />
        )}
      </div>
      <ReadOut
        people={people}
        said={call.lines.filter(({ isOver }) => isOver)}
      />
      <CallControls
        call={view}
        part={part}
        onPartChange={
          call.isKnock ? undefined : (next: Part) => team.setPart(call.id, next)
        }
        isHandUp={mine?.handAt !== undefined}
        onHandChange={
          call.isKnock || isTalking
            ? undefined
            : isUp => team.setHand(isUp, call.id)
        }
        hasCaptions={hasCaptions}
        onCaptionsChange={setHasCaptions}
        leaveText={call.isKnock ? 'End the call' : 'Leave'}
        onLeave={leave}
      >
        {!isWide && (
          <ToggleButton
            pressed={isWriting}
            onPressedChange={setIsWriting}
            color="primary"
          >
            <Icon name={isTalking ? 'keyboard' : 'comment'} size="small" />
            <span>{isTalking ? 'Say' : 'Ask'}</span>
          </ToggleButton>
        )}
        {!isPhone && isTalking && (
          <Button onClick={() => setIsDressing(true)}>
            <Icon name="image" size="small" />
            <span>Backdrop</span>
          </Button>
        )}
      </CallControls>
      <Modal
        active={isDressing}
        onClose={() => setIsDressing(false)}
        aria-label="Your backdrop"
      >
        <div className="call-backdrops">{backdrops}</div>
      </Modal>
    </div>
  );
}

/** A call: its lobby, its stage, and what is left once it's over. */
export function CallPage() {
  const { call: id } = useParams();
  const { me, setPart } = useTeam();
  const calls = useCalls();
  const { people } = useHumbrook();
  const call = calls.find(one => one.id === id);

  // A call of two has the whole of whoever is in it, so they leave off talking
  // or listening in any other.
  const isTaken = Boolean(call?.isKnock && call.isLive && call.canRead);
  const elsewhere = calls.find(
    one =>
      one !== call &&
      one.isLive &&
      one.people.some(({ who, part }) => who === me && part !== 'reading')
  );
  // Another call of two ends, as it does when they leave it.
  const otherId = elsewhere?.id;
  const otherPart = elsewhere?.isKnock ? null : 'reading';
  useEffect(() => {
    if (isTaken && otherId) setPart(otherId, otherPart);
  }, [isTaken, otherId, otherPart, setPart]);

  if (call?.canRead) return <InCall key={call.id} call={call} />;
  const names = call?.members
    .map(who => people.find(person => person.id === who)?.first)
    .join(' and ');
  return (
    <div className="call-over">
      {call && <Faces who={call.members} />}
      <EmptyState
        icon={<Icon name={call ? 'lock' : 'phone-slash'} />}
        title={call ? 'This call is private' : 'There’s no call here'}
        description={
          call
            ? `Only ${names} can read it.`
            : 'It may have been from another visit.'
        }
      >
        <Button as={Link} to={call ? addressOf(call.channel) : '/app'}>
          Back to the team
        </Button>
      </EmptyState>
      <Paragraph visibility="sr-only">
        Nothing of what was said is shown.
      </Paragraph>
    </div>
  );
}
