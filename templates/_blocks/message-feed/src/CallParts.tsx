import { useId, type ReactNode } from 'react';
import {
  Block,
  Icon,
  Message,
  Paragraph,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import type { CallPart, FeedCall } from './types';

/** Seconds as a call counts them: 1:15. */
export const clockTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

const PARTS: CallPart[] = ['talking', 'listening', 'reading'];

/** How many are in a call each way, counted from the people in it. */
export function countsText(people: FeedCall['people']) {
  return PARTS.map(part => ({
    part,
    count: people.filter(person => person.part === part).length,
  }))
    .filter(({ count }) => count > 0)
    .map(({ part, count }) => `${count} ${part}`)
    .join(', ');
}

/** Bars that stand for a voice. The words beside them say it. */
export const Bars = () => (
  <span className="message-feed-bars" aria-hidden="true">
    <span />
    <span />
    <span />
  </span>
);

/** The wave that runs beside a call, in place of the feed's straight line. */
export function Wave() {
  const id = `message-feed-wave-${useId().replace(/\W/g, '')}`;
  return (
    <svg className="message-feed-wave" aria-hidden="true">
      <defs>
        <pattern id={id} width="16" height="22" patternUnits="userSpaceOnUse">
          <path
            d="M8 0C1.5 5.5 1.5 5.5 8 11S14.5 16.5 8 22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
          />
        </pattern>
      </defs>
      <rect width="16" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** The card a call opens with, in the feed. */
export function CallCard({
  call,
  openedBy,
  openedAt,
  readers,
  actions,
}: {
  call: FeedCall;
  openedBy: string;
  /** The time it opened, as the feed writes times. */
  openedAt: string;
  /** The names of those who can read a private one. */
  readers?: string;
  actions?: ReactNode;
}) {
  return (
    <Message color="warning" mb="2">
      <Message.Body>
        <div className="message-feed-call-head">
          <div>
            <Title as="h3" textSize="6" mb="0">
              {call.title}
              {/[.?!]$/.test(call.title) ? '' : ','} {call.minutes}{' '}
              {call.minutes === 1 ? 'minute' : 'minutes'}
            </Title>
            <Paragraph textSize="6" mb="0">
              {openedBy} opened it at {openedAt}.{' '}
              {call.isLive ? 'Live for ' : 'It took '}
              {/* The feed is a live region, and a clock isn't news. */}
              <Strong aria-live="off">{clockTime(call.seconds)}</Strong>.
            </Paragraph>
          </div>
          {actions}
        </div>
        <Paragraph aria-live="off" textSize="7" mt="2" mb="0">
          <Icon name={call.isPrivate ? 'lock' : 'eye'} size="small" mr="1" />
          {call.isPrivate
            ? `Only ${readers} can read this call.`
            : call.isLive && call.people.length > 0
              ? `${countsText(call.people)}. Everyone in ${call.channel} can read this call.`
              : `Everyone in ${call.channel} can read what was said.`}
        </Paragraph>
      </Message.Body>
    </Message>
  );
}

/** Names in a sentence: "Greer, Yusra and you". */
export const listed = (names: string[]) =>
  names.length > 1
    ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
    : names.join();

/** What a call that's over folds into: what it took, who was there, what came of it. */
export function EndedCall({
  call,
  endedAt,
  talked,
  followed,
  picture,
  summary,
  actions,
}: {
  call: FeedCall;
  /** The time it ended, as the feed writes times. */
  endedAt: string;
  /** The names of those who said something, and of those who didn't. */
  talked: string[];
  followed: string[];
  picture?: ReactNode;
  summary?: ReactNode;
  actions: ReactNode;
}) {
  const they = (names: string[], did: string) =>
    names.length > 0 && ` ${capital(listed(names))} ${did}.`;
  return (
    <div className="message-feed-ended">
      <div className="message-feed-ended-head">
        <div>
          <Title as="h3" textSize="5" mb="1">
            {call.title}
          </Title>
          <Paragraph mb="0">
            It took <Strong>{clockTime(call.seconds)}</Strong> of {call.minutes}{' '}
            {call.minutes === 1 ? 'minute' : 'minutes'}, and ended at {endedAt}.
          </Paragraph>
          <Paragraph mb="0">
            {call.isPrivate && (
              <>
                <Icon name="lock" size="small" mr="1" />
                Only the people in it can read it.
              </>
            )}
            {they(talked, 'talked')}
            {they(followed, 'followed along')}
          </Paragraph>
        </div>
        {picture && (
          <div className="message-feed-ended-picture" aria-hidden="true">
            {picture}
          </div>
        )}
      </div>
      {summary && <div className="message-feed-ended-summary">{summary}</div>}
      <div className="message-feed-ended-actions">{actions}</div>
    </div>
  );
}

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

/** A private call as anyone else sees it: who, and for how long. */
export function ClosedCall({ call, names }: { call: FeedCall; names: string }) {
  return (
    <div className="message-feed-closed">
      <Paragraph textWeight="semibold" mb="0">
        {names} {call.isLive ? 'are' : 'were'} in a private call
      </Paragraph>
      <Paragraph textSize="7" mb="0">
        <Span aria-live="off">
          {call.isLive
            ? `${clockTime(call.seconds)} so far.`
            : `It took ${clockTime(call.seconds)}.`}
        </Span>{' '}
        Only they can read it.
      </Paragraph>
    </div>
  );
}

/**
 * One line that keeps a live call in sight while the feed scrolls: its name,
 * how long it has run and who is in it. `actions` is where an app puts its
 * own ways in, such as listening.
 */
export function CallStrip({
  call,
  actions,
}: {
  call: FeedCall;
  actions?: ReactNode;
}) {
  if (!call.isLive) return null;
  return (
    <Block className="message-feed-strip" mb="0">
      <Bars />
      <Span flexGrow="1">
        <Strong>{call.title}</Strong>, live for {clockTime(call.seconds)}.{' '}
        <span className="message-feed-strip-counts">
          {countsText(call.people)}.
        </span>
      </Span>
      {actions}
    </Block>
  );
}
