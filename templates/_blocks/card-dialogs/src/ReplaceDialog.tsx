// A new card for one that's lost, stolen or bent: what happened decides
// whether the number changes, and how fast it comes.
import { useState, type FormEvent, type ReactNode } from 'react';
import { Button, RadioCard, Radios } from '@allxsmith/bestax-bulma';
import {
  AccountDialog,
  DialogActions,
} from '../auth-kit/components/AccountDialog.tsx';
import { Callout, ChoiceGrid, ending, useChange } from '../fintech-kit';

/** Something that can happen to a card. */
export interface ReplaceReason<Reason extends string = string> {
  id: Reason;
  title: string;
  description: string;
  /** The new card has a new number, and the old one stops at once. */
  newNumber: boolean;
}

/** A way the new card can come. */
export interface DeliverySpeed<Speed extends string = string> {
  id: Speed;
  title: string;
  description: string;
}

export interface CardOrder<
  Reason extends string = BankReason,
  Speed extends string = BankSpeed,
> {
  reason: Reason;
  speed: Speed;
}

type BankReason = 'lost' | 'stolen' | 'damaged';
type BankSpeed = 'standard' | 'express';

const REASONS: ReplaceReason<BankReason>[] = [
  {
    id: 'lost',
    title: "It's lost",
    description: 'A new number, and the old one stops now',
    newNumber: true,
  },
  {
    id: 'stolen',
    title: 'It was stolen',
    description: 'A new number, and the old one stops now',
    newNumber: true,
  },
  {
    id: 'damaged',
    title: "It's damaged",
    description: 'The same number on new plastic',
    newNumber: false,
  },
];

const SPEEDS: DeliverySpeed<BankSpeed>[] = [
  { id: 'standard', title: '5 to 7 days', description: 'Free' },
  { id: 'express', title: '2 days', description: 'Free' },
];

export function ReplaceDialog<
  Reason extends string = BankReason,
  Speed extends string = BankSpeed,
>({
  last4,
  // The bank's own lists, for a template that gives none, whose types are
  // then the bank's too.
  reasons = REASONS as ReplaceReason<string>[] as ReplaceReason<Reason>[],
  speeds = SPEEDS as DeliverySpeed<string>[] as DeliverySpeed<Speed>[],
  moves = 'Autopay moves to the new number on its own.',
  onReplace,
  onSaved,
  onClose,
}: {
  /** The last four digits of the card being replaced. */
  last4: string;
  /** What can have happened, at least one. The first starts picked. */
  reasons?: readonly ReplaceReason<Reason>[];
  /** How the card can come, at least one. With one, the dialog doesn't ask. */
  speeds?: readonly DeliverySpeed<Speed>[];
  /** What else follows the new number, said when the number changes. */
  moves?: ReactNode;
  /** Orders the card, and rejects with what to say when it can't. */
  onReplace: (order: CardOrder<Reason, Speed>) => Promise<unknown>;
  /** Called once it's ordered and the page's figures have loaded again. */
  onSaved: () => void;
  onClose: () => void;
}) {
  const { busy, error, run } = useChange();
  const [reason, setReason] = useState(reasons[0].id);
  const [speed, setSpeed] = useState(speeds[0].id);
  const order = async (event: FormEvent) => {
    event.preventDefault();
    if (await run(() => onReplace({ reason, speed }))) onSaved();
  };
  return (
    <AccountDialog
      icon="rotate"
      title="Replace the card"
      onClose={busy ? undefined : onClose}
      footer={
        <DialogActions onCancel={busy ? undefined : onClose}>
          <Button
            type="submit"
            form="replace-card"
            color="primary"
            isLoading={busy}
          >
            Replace card
          </Button>
        </DialogActions>
      }
    >
      <form id="replace-card" onSubmit={event => void order(event)}>
        {error && (
          <Callout
            color="danger"
            icon="circle-exclamation"
            title={error}
            role="alert"
          />
        )}
        <Radios
          label="What happened?"
          name="reason"
          value={reason}
          onChange={value => setReason(value as Reason)}
        >
          <ChoiceGrid>
            {reasons.map(({ id, title, description }) => (
              <RadioCard
                key={id}
                value={id}
                title={title}
                description={description}
              />
            ))}
          </ChoiceGrid>
        </Radios>
        {speeds.length > 1 && (
          <Radios
            label="How fast"
            name="speed"
            value={speed}
            onChange={value => setSpeed(value as Speed)}
          >
            <ChoiceGrid>
              {speeds.map(({ id, title, description }) => (
                <RadioCard
                  key={id}
                  value={id}
                  title={title}
                  description={description}
                />
              ))}
            </ChoiceGrid>
          </Radios>
        )}
        {reasons.find(({ id }) => id === reason)?.newNumber && (
          <Callout
            color="warning"
            icon="triangle-exclamation"
            title={`Card ${ending(last4)} stops working right away`}
          >
            {moves}
          </Callout>
        )}
      </form>
    </AccountDialog>
  );
}
