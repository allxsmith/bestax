import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import {
  Button,
  DescriptionList,
  Flex,
  Icon,
  IconButton,
  Paragraph,
  Rate,
  Strong,
  TableOfContents,
  Title,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import { focusIfLost } from '../blocks/lost-focus';
import { clockTime, type FeedCall } from '../blocks/message-feed';
import {
  PauseTeam,
  timeIn,
  useMyTimeZone,
  useTeam,
  type TeamCall,
} from '../blocks/scripted-team';
import { CallDecisions } from '../composites/CallDecisions';
import { CallFaces, ToTheSentence, talkersIn } from '../composites/CallOutcome';
import { JotMark } from '../composites/drawings';
import { PersonPill } from '../composites/PersonPill';
import {
  RecordWords,
  momentId,
  momentsOf,
  type Moment,
} from '../composites/RecordWords';
import { feedCall } from '../composites/calls';
import { dayOf, longDay } from '../composites/days';
import { addressOf } from '../composites/humbrook';
import { useCallNotes, type CallNotes } from '../composites/useCallNotes';
import { useChannels } from '../composites/useTeamData';
import { useWidth } from '../composites/useWidth';
import { directWith } from '../data/direct';
import { saveRating, savedRating } from '../data/rating';

/** The id an address goes to. */
function idIn(hash: string) {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    // Not an encoded name, so it's nothing here.
    return undefined;
  }
}

/** What is known of the call without reading a word of it. */
function Facts({
  call,
  when,
  readers,
  notes,
}: {
  call: FeedCall;
  when: string;
  readers: string;
  notes?: CallNotes;
}) {
  const userId = useSession()?.user.id ?? '';
  const [stars, setStars] = useState(() => savedRating(userId, call.id ?? ''));
  const talked = talkersIn(call);
  const followed = (call.members ?? []).filter(who => !talked.includes(who));
  const pills = (who: string[]) => (
    <span className="record-people">
      {who.map(id => (
        <PersonPill key={id} who={id} isPlain />
      ))}
    </span>
  );
  // The first thing said once it was on the screen.
  const shares = (call.shares ?? []).map(share => ({
    ...share,
    line: call.lines.find(({ from }) => from >= share.from)?.id,
  }));
  return (
    <>
      <DescriptionList
        className="record-facts"
        orientation="horizontal"
        hasDividers
        aria-label="About the call"
      >
        <DescriptionList.Item label="When" value={when} />
        <DescriptionList.Item
          label="Length"
          value={`${clockTime(call.seconds)} of ${call.minutes} ${call.minutes === 1 ? 'minute' : 'minutes'}`}
        />
        {talked.length > 0 && (
          <DescriptionList.Item label="Talked" value={pills(talked)} />
        )}
        {followed.length > 0 && (
          <DescriptionList.Item
            label="Followed along"
            value={pills(followed)}
          />
        )}
        {shares.map(({ id, what, line }) => (
          <DescriptionList.Item
            key={id}
            label="Shown"
            value={
              <>
                {what[0].toUpperCase() + what.slice(1)}{' '}
                {line && <ToTheSentence call={call} line={line} />}
              </>
            }
          />
        ))}
        <DescriptionList.Item label="Open to" value={readers} />
      </DescriptionList>
      {notes && (
        <div className="record-rate">
          <Rate
            label="How close were Jot’s notes?"
            message="Only you see this."
            color="warning"
            value={stars}
            onChange={next => {
              setStars(next);
              saveRating(userId, notes.call, next);
            }}
          />
        </div>
      )}
    </>
  );
}

/** The moments of a call, which follow the page as it scrolls. */
function Moments({
  moments,
  isFolded,
}: {
  moments: Moment[];
  isFolded: boolean;
}) {
  const list = (
    <TableOfContents
      isSticky={!isFolded}
      labels={{ title: 'Moments' }}
      items={moments.map(({ id, title, from }) => ({
        id: momentId(id),
        label: (
          <span className="record-toc-item">
            <span>{title}</span> <span>{clockTime(from)}</span>
          </span>
        ),
      }))}
    />
  );
  return isFolded ? (
    <details className="record-moments">
      <summary>
        <Icon name="list-ul" size="small" /> Moments
      </summary>
      {list}
    </details>
  ) : (
    <div className="record-toc">{list}</div>
  );
}

/**
 * All that is left of a call once it's over: what was decided, what to know if
 * you missed it, and the words, with a list of the moments in them. It
 * scrolls with the page, which is what the list follows.
 */
export function CallRecord({ call: ended }: { call: TeamCall }) {
  const { script, me } = useTeam();
  const channels = useChannels();
  const width = useWidth();
  const timeZone = useMyTimeZone();
  const { key, hash } = useLocation();
  const notes = useCallNotes(ended);
  const headRef = useRef<HTMLDivElement>(null);
  const channel = channels.find(({ id }) => id === ended.channel);
  const other = directWith(ended.channel);
  const back = addressOf(ended.channel);
  const call = feedCall(ended, channel?.name ?? '');
  const moments = momentsOf(call, notes);
  const isPhone = width === 'phone';

  const goal = idIn(hash);
  const marked = call.lines.find(({ id }) => id === goal)?.id;
  useEffect(() => {
    const line = marked === undefined ? null : document.getElementById(marked);
    if (!line) {
      // Safari gives a link no focus, so the moment it went to takes it.
      focusIfLost(
        document.querySelector<HTMLElement>(
          `h3[id="${CSS.escape(goal ?? '')}"]`
        ) ?? headRef.current?.querySelector('h1')
      );
      return;
    }
    // Under its moment's heading, so the list marks that one, if both fit.
    const moment = line.closest('section')?.querySelector('h3');
    moment?.scrollIntoView();
    if (
      !moment ||
      line.getBoundingClientRect().bottom > window.innerHeight * 0.8
    )
      line.scrollIntoView({ block: 'center' });
    line.tabIndex = -1;
    line.focus({ preventScroll: true });
    // Each time they ask for it, the same one too.
  }, [key, goal, marked]);

  const when = `${longDay(dayOf(ended.openedAt, timeZone))} at ${timeIn(ended.openedAt, timeZone)}`;
  // One planned for its people alone has no channel.
  const place = other ? `your messages with ${channel?.name}` : channel?.name;
  const toBack = channel ? 'Back to the feed' : 'Back to the agenda';
  const readers = ended.isPrivate
    ? `Only ${other ? 'the two of you' : 'the people in it'}`
    : `Everyone in ${channel?.name}`;
  const toc = moments.length > 0 && (
    <Moments moments={moments} isFolded={isPhone} />
  );

  return (
    <div className={`record${toc ? '' : ' has-no-moments'}`}>
      <Flex
        as="header"
        className="conversation-head record-head"
        alignItems="center"
        gap="2"
      >
        {isPhone && (
          <IconButton
            as={Link}
            to={back}
            color="ghost"
            icon={<Icon name="chevron-left" />}
            aria-label={toBack}
          />
        )}
        <div className="conversation-name" ref={headRef}>
          <Title as="h1" tabIndex={-1} textSize="5" mb="0">
            {call.title}
          </Title>
          <Paragraph textSize="7" className="is-quiet" mb="0">
            <Icon
              name={channel?.icon ?? (other ? 'user' : 'lock')}
              size="small"
            />{' '}
            {other
              ? `You and ${channel?.name}`
              : (channel?.name ?? 'A private call')}
            . The call is over.
          </Paragraph>
        </div>
        <PauseTeam className="conversation-pause" />
        {!isPhone && (
          <Button as={Link} to={back} size="small">
            <Icon name="arrow-left" size="small" />
            <span>{toBack}</span>
          </Button>
        )}
      </Flex>
      <div className="record-room">
        {!isPhone && toc}
        {(notes || isPhone) && (
          <div className="record-notes">
            {isPhone && <CallFaces who={talkersIn(call)} />}
            {notes && (
              <>
                {notes.order.length > 0 && (
                  <CallDecisions
                    call={call}
                    notes={notes}
                    owners={(channel?.members ?? [me]).filter(id =>
                      script.people.some(one => one.id === id && !one.isGuest)
                    )}
                  />
                )}
                {notes.catchUps.length > 0 && (
                  <section
                    className="record-missed"
                    aria-labelledby="record-missed"
                  >
                    <Flex alignItems="center" gap="2" mb="2">
                      <span className="jot-mark">
                        <JotMark />
                      </span>
                      <Title as="h2" id="record-missed" textSize="5" mb="0">
                        If you missed it
                      </Title>
                    </Flex>
                    <ul>
                      {notes.catchUps.map(({ id, text, line }) => (
                        <li key={id}>
                          {text} <ToTheSentence call={call} line={line} />
                        </li>
                      ))}
                    </ul>
                    <Paragraph textSize="7" className="is-quiet" mt="3" mb="0">
                      <Strong>
                        Jot’s notes were written in advance for this demo.
                      </Strong>{' '}
                      Jot is an AI, and nothing it suggests counts until one of
                      you confirms it.
                    </Paragraph>
                  </section>
                )}
              </>
            )}
          </div>
        )}
        <aside className="record-about" aria-label="About the call">
          {!isPhone && <CallFaces who={talkersIn(call)} />}
          <Facts call={call} when={when} readers={readers} notes={notes} />
        </aside>
        <section className="record-all" aria-labelledby="record-all">
          {isPhone && toc}
          <Title as="h2" id="record-all" textSize="5" mb="3">
            The words, in order
          </Title>
          <RecordWords
            call={call}
            channel={ended.channel}
            place={place}
            notes={notes}
            moments={moments}
            marked={marked}
          />
        </section>
      </div>
    </div>
  );
}
