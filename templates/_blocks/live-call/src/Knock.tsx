import type { ReactNode } from 'react';
import {
  Box,
  Button,
  Flex,
  Icon,
  Loading,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import type { CallPerson } from './types';
import { minutesText } from './words';

export type KnockAnswer = 'now' | 'soon' | 'writing';

/** The three ways to answer a knock, for whatever else lists one. */
export const KNOCK_ANSWERS: {
  answer: KnockAnswer;
  icon: string;
  name: string;
}[] = [
  { answer: 'now', icon: 'phone', name: 'Now' },
  { answer: 'soon', icon: 'clock', name: 'In 10 min' },
  { answer: 'writing', icon: 'pen', name: 'In writing' },
];

export interface KnockCardProps {
  from: CallPerson;
  reason: string;
  minutes: number;
  /** Who could read the call: "only the two of you". */
  readers: string;
  onAnswer: (answer: KnockAnswer) => void;
}

/**
 * Someone at your door, with why and for how long. It makes no sound and
 * takes no focus, so whatever you were doing stays yours.
 */
export function KnockCard({
  from,
  reason,
  minutes,
  readers,
  onAnswer,
}: KnockCardProps) {
  return (
    <Box
      role="region"
      className="live-call-knock"
      aria-label={`${from.first} is knocking`}
      mb="0"
    >
      <Flex gap="3">
        <span className="live-call-knock-picture" aria-hidden="true">
          {from.picture}
        </span>
        <div>
          <Paragraph textSize="7" mb="0">
            {from.first} is knocking
          </Paragraph>
          <Title as="h2" textSize="5" mb="0">
            {reason}
          </Title>
          <Paragraph textSize="7" mb="0">
            {minutesText(minutes)}, {readers}
          </Paragraph>
        </div>
      </Flex>
      <div className="live-call-knock-answers">
        {KNOCK_ANSWERS.map(({ answer, icon, name }) => (
          <Button
            key={answer}
            color={answer === 'now' ? 'primary' : undefined}
            onClick={() => onAnswer(answer)}
          >
            <Icon name={icon} size="small" />
            <span>{name}</span>
          </Button>
        ))}
      </div>
    </Box>
  );
}

export interface KnockSlipProps {
  reason: string;
  /** Where it stands: "Knocking on Greer’s door. 5 minutes." */
  text: ReactNode;
  icon?: string;
  /** Whether it's still waiting for an answer. */
  isWaiting?: boolean;
  /** What can be done about it. */
  children?: ReactNode;
}

/** Where a knock has got to, beside the messages with that person. */
export function KnockSlip({
  reason,
  text,
  icon = 'door-open',
  isWaiting = false,
  children,
}: KnockSlipProps) {
  return (
    <div className={`live-call-slip${isWaiting ? ' is-waiting' : ''}`}>
      <span className="live-call-slip-mark" aria-hidden="true">
        {isWaiting ? (
          <Loading active size="small" color="warning" />
        ) : (
          <Icon name={icon} size="small" />
        )}
      </span>
      <div>
        <Paragraph textWeight="semibold" mb="0">
          {reason}
        </Paragraph>
        <Paragraph textSize="7" mb="0">
          {text}
        </Paragraph>
      </div>
      {children}
    </div>
  );
}
