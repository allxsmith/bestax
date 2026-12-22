// What the card may spend: a month, each purchase, cash a day, and the kinds
// of shop it turns down.
import { useState, type FormEvent } from 'react';
import {
  Button,
  CheckboxCard,
  Checkboxes,
  Column,
  Columns,
  Numberinput,
  Paragraph,
} from '@allxsmith/bestax-bulma';
import {
  AccountDialog,
  DialogActions,
} from '../blocks/auth-kit/components/AccountDialog.tsx';
import { Callout } from '../blocks/fintech-kit';
import { bankApi, type CategoryId, type Limits } from '../api';
import { CATEGORIES } from '../data/seed';
import { useChange } from './useChange';

export function LimitsDialog({
  limits: saved,
  most,
  onClose,
  onSaved,
}: {
  limits: Limits;
  /** The card's credit limit, which no spending limit goes over. */
  most: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { busy, error, run } = useChange();
  const [limits, setLimits] = useState(saved);
  const change = (more: Partial<Limits>) =>
    setLimits(was => ({ ...was, ...more }));
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (await run(() => bankApi.setLimits(limits))) onSaved();
  };
  return (
    <AccountDialog
      icon="sliders"
      title="Spending limits"
      intro="Purchases over a limit are declined. The month starts again on the 1st."
      onClose={busy ? undefined : onClose}
      footer={
        <DialogActions onCancel={busy ? undefined : onClose}>
          <Button
            type="submit"
            form="card-limits"
            color="primary"
            isLoading={busy}
          >
            Save limits
          </Button>
        </DialogActions>
      }
    >
      <form id="card-limits" onSubmit={event => void save(event)}>
        {error && (
          <Callout
            color="danger"
            icon="circle-exclamation"
            title={error}
            role="alert"
          />
        )}
        <Numberinput
          label="A month, in dollars"
          min={200}
          max={most}
          step={100}
          value={limits.monthly}
          onChange={monthly => change({ monthly })}
        />
        <Columns>
          <Column sizeTablet="half">
            <Numberinput
              label="Each purchase"
              min={50}
              max={most}
              step={50}
              value={limits.perPurchase}
              onChange={perPurchase => change({ perPurchase })}
            />
          </Column>
          <Column sizeTablet="half">
            <Numberinput
              label="Cash a day, at ATMs"
              min={0}
              max={500}
              step={20}
              value={limits.cashDay}
              onChange={cashDay => change({ cashDay })}
            />
          </Column>
        </Columns>
        <Checkboxes
          label="Turn these down"
          value={limits.blocked}
          onChange={blocked => change({ blocked: blocked as CategoryId[] })}
        >
          {CATEGORIES.map(({ id, name }) => (
            <CheckboxCard key={id} value={id} title={name} />
          ))}
        </Checkboxes>
        <Paragraph textSize="7" textColor="grey" mt="3">
          Set cash a day to 0 to turn it off.
        </Paragraph>
      </form>
    </AccountDialog>
  );
}
