import type { ReactNode, Ref } from 'react';
import {
  Flex,
  Icon,
  Paragraph,
  RingProgress,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import type { Call } from './types';
import { clock, minutesText } from './words';

export interface CallHeadProps {
  call: Call;
  /** Where the call is, such as its channel's name. */
  place?: ReactNode;
  /** Who can read it: "Everyone in Haywain launch can read it". */
  readers: string;
  /** What stands before the ring, such as a phone's way out. */
  start?: ReactNode;
  /** What stands at the end, such as a way back. */
  end?: ReactNode;
  /** Takes the heading, for the focus as the page opens. */
  titleRef?: Ref<HTMLDivElement>;
}

/** What the call is about, how far into its time it is, and who can read it. */
export function CallHead({
  call,
  place,
  readers,
  start,
  end,
  titleRef,
}: CallHeadProps) {
  const isOver = call.seconds > call.minutes * 60;
  return (
    <Flex as="header" className="live-call-head" alignItems="center" gap="3">
      {start}
      <RingProgress
        className="live-call-ring"
        label="Time used"
        value={Math.min(call.seconds, call.minutes * 60)}
        max={call.minutes * 60}
        color={isOver ? 'danger' : 'warning'}
        aria-valuetext={`${clock(call.seconds)} of ${minutesText(call.minutes)}`}
      >
        <span className="live-call-bars">
          <span />
          <span />
          <span />
        </span>
      </RingProgress>
      <div className="live-call-name" ref={titleRef}>
        <Title as="h1" tabIndex={-1} textSize="5" mb="0">
          {call.title}
        </Title>
        <Paragraph textSize="7" mb="0">
          <Strong>{clock(call.seconds)}</Strong> of {minutesText(call.minutes)}
          {place && <span className="live-call-place">{place}</span>}
        </Paragraph>
      </div>
      <Span className="live-call-readers" textSize="7">
        <Icon name={call.isPrivate ? 'lock' : 'eye'} size="small" />
        <span>{readers}</span>
      </Span>
      {end}
    </Flex>
  );
}
