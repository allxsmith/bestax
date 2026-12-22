// A new card for one that's lost, stolen or bent: what happened decides
// whether the number changes, and how fast it comes.
import { useState, type FormEvent } from 'react';
import { Button, RadioCard, Radios } from '@allxsmith/bestax-bulma';
import {
  AccountDialog,
  DialogActions,
} from '../blocks/auth-kit/components/AccountDialog.tsx';
import { Callout, ending } from '../blocks/fintech-kit';
import { bankApi, type Replacement } from '../api';
import { ChoiceGrid } from './ChoiceGrid';
import { useChange } from './useChange';

export function ReplaceDialog({
  last4,
  onClose,
  onSaved,
}: {
  last4: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { busy, error, run } = useChange();
  const [reason, setReason] = useState<Replacement['reason']>('lost');
  const [speed, setSpeed] = useState<Replacement['speed']>('standard');
  const order = async (event: FormEvent) => {
    event.preventDefault();
    if (await run(() => bankApi.replace({ reason, speed }))) onSaved();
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
          onChange={value => setReason(value as Replacement['reason'])}
        >
          <ChoiceGrid>
            {' '}
            <RadioCard
              value="lost"
              title="It's lost"
              description="A new number, and the old one stops now"
            />
            <RadioCard
              value="stolen"
              title="It was stolen"
              description="A new number, and the old one stops now"
            />
            <RadioCard
              value="damaged"
              title="It's damaged"
              description="The same number on new plastic"
            />
          </ChoiceGrid>
        </Radios>
        <Radios
          label="How fast"
          name="speed"
          value={speed}
          onChange={value => setSpeed(value as Replacement['speed'])}
        >
          <ChoiceGrid>
            {' '}
            <RadioCard
              value="standard"
              title="5 to 7 days"
              description="Free"
            />
            <RadioCard value="express" title="2 days" description="Free" />
          </ChoiceGrid>
        </Radios>
        {reason !== 'damaged' && (
          <Callout
            color="warning"
            icon="triangle-exclamation"
            title={`Card ${ending(last4)} stops working right away`}
          >
            Autopay moves to the new number on its own.
          </Callout>
        )}
      </form>
    </AccountDialog>
  );
}
