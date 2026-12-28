// The small pieces every page shares: a face, a label, a status, and an icon
// beside words.
import type { ReactNode } from 'react';
import { Avatar, ColorSwatch, Icon, Span, Tag } from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import { TEAM, type Label, type PersonId, type Status } from '../data/seed';
import { useMail } from './useMail';

export function Face({
  who,
  size = 24,
  isNamed = false,
}: {
  who: PersonId;
  size?: number;
  /** Says the name to a screen reader, where no words beside it do. */
  isNamed?: boolean;
}) {
  const { personName } = useMail();
  const name = personName(who);
  return (
    <Avatar
      as="span"
      name={name}
      color={TEAM[who].color}
      className="face"
      size={size}
      aria-hidden={isNamed ? undefined : true}
      title={isNamed ? name : undefined}
    />
  );
}

export const Sender = ({
  name,
  size = 40,
}: {
  name: string;
  size?: number;
}) => (
  <Avatar
    as="span"
    name={name.replace(/^(Coach|Dr|Mr|Ms)\.? /, '')}
    color="light"
    size={size}
    aria-hidden
  />
);

/** The label's name beside its color, so the color is never the only sign. */
export const LabelTag = ({ label }: { label: Label }) => (
  <Tag className="label-tag">
    <ColorSwatch
      color={label.color}
      isRounded
      aria-hidden
      className="dot"
      mr="1"
    />
    {label.name}
  </Tag>
);

export const STATUS: Record<
  Status,
  { name: string; icon: string; color: 'primary' | 'warning' | 'success' }
> = {
  open: { name: 'Open', icon: 'circle-dot', color: 'primary' },
  waiting: { name: 'Waiting', icon: 'hourglass-half', color: 'warning' },
  done: { name: 'Done', icon: 'circle-check', color: 'success' },
};

/** An icon and words that stay on one line. */
export const With = ({
  icon,
  children,
}: {
  icon: string;
  children: ReactNode;
}) => (
  <Span alignItems="center" gap="1" display="inline-flex">
    <Icon name={icon} size="small" />
    <Span>{children}</Span>
  </Span>
);

/** Beside someone who's away, when they're back. */
export const AwayTag = ({ children }: { children: string }) => (
  <PaleTag color="warning" isRounded>
    <Icon name="plane" size="small" mr="1" ml="0" />
    <Span>{children}</Span>
  </PaleTag>
);

/** 1 conversation, 3 conversations. */
export const howMany = (count: number, word = 'conversation') =>
  `${count} ${word}${count === 1 ? '' : 's'}`;
