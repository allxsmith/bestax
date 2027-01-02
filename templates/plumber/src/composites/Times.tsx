import { useEffect, useId, useRef } from 'react';
import {
  Block,
  Button,
  Flex,
  Loader,
  Paragraph,
  RadioCard,
  Title,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../blocks/lost-focus';
import { PaleNotice } from '../blocks/pale-tones';
import { between, byDay, dayLine, dayName } from '../format.ts';
import { firstName, PHONE, plumberOf } from '../site.ts';
import type { Slot } from '../visits/types.ts';

/** The free times by day, each a card to pick. */
export function Times({
  slots,
  hasFailed,
  failures,
  onRetry,
  value,
  onChange,
  label,
}: {
  /** Undefined until the diary has answered. */
  slots?: Slot[];
  hasFailed: boolean;
  failures: number;
  onRetry: () => void;
  value: string;
  onChange: (id: string) => void;
  label: string;
}) {
  const nameId = useId();
  const daysRef = useRef<HTMLDivElement>(null);
  const noneRef = useRef<HTMLDivElement>(null);
  // The button that tried again has gone, so the times take its focus, or the
  // words that say there are none.
  const isBack = Boolean(slots) && failures > 0;
  useEffect(() => {
    if (isBack)
      focusIfLost(
        daysRef.current?.querySelector<HTMLElement>('input:checked, input') ??
          noneRef.current
      );
  }, [isBack]);

  if (hasFailed && !slots)
    return (
      <PaleNotice color="danger">
        {/* A new one each time, so a second failure is told too. */}
        <Paragraph key={failures} role="alert">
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
      <div ref={noneRef} tabIndex={-1} className="none">
        <Paragraph>
          Every time we have is taken. Call {PHONE}, and we’ll see what we can
          move.
        </Paragraph>
      </div>
    );
  return (
    <div ref={daysRef} role="radiogroup" aria-label={label} className="days">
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
