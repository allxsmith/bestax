import { useId } from 'react';
import {
  Block,
  Button,
  Flex,
  Loader,
  Paragraph,
  RadioCard,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleNotice } from '../blocks/pale-tones';
import { between, byDay, dayLine, dayName } from '../format.ts';
import { firstName, PHONE, plumberOf } from '../site.ts';
import type { Slot } from '../visits/types.ts';

/** The free times by day, each a card to pick. */
export function Times({
  slots,
  hasFailed,
  onRetry,
  value,
  onChange,
  label,
}: {
  /** Undefined until the diary has answered. */
  slots?: Slot[];
  hasFailed: boolean;
  onRetry: () => void;
  value: string;
  onChange: (id: string) => void;
  label: string;
}) {
  const nameId = useId();
  if (hasFailed && !slots)
    return (
      <PaleNotice color="danger" role="alert">
        <Paragraph>
          We can’t see our diary right now. Try again, or call {PHONE}.
        </Paragraph>
        <Button type="button" mt="3" onClick={onRetry}>
          Try again
        </Button>
      </PaleNotice>
    );
  if (!slots)
    return (
      <Flex alignItems="center" gap="3" py="5">
        <Loader aria-label="Looking in the diary" />
        <span>Looking in the diary</span>
      </Flex>
    );
  if (!slots.length)
    return (
      <Paragraph>
        Every time we have is taken. Call {PHONE}, and we’ll see what we can
        move.
      </Paragraph>
    );
  return (
    <div role="radiogroup" aria-label={label} className="days">
      {byDay(slots).map(({ day, slots: each }) => (
        <Block key={+day} role="group" aria-labelledby={`${nameId}-${+day}`}>
          <Title as="h3" id={`${nameId}-${+day}`}>
            {dayName(day)}
          </Title>
          <Paragraph>{dayLine(day)}</Paragraph>
          {each.map(slot => (
            <RadioCard
              key={slot.id}
              name={nameId}
              value={slot.id}
              hasIndicator={false}
              checked={slot.id === value}
              onChange={() => onChange(slot.id)}
              title={between(slot)}
              description={firstName(plumberOf(slot.plumber))}
            />
          ))}
        </Block>
      ))}
    </div>
  );
}
