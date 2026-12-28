// What the card may spend: a month, each purchase, cash a day, and the kinds
// of shop it turns down.
import { useState, type FormEvent, type ReactNode } from 'react';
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
} from '../auth-kit/components/AccountDialog.tsx';
import { Callout, useChange } from '../fintech-kit';

/** The limits a card keeps, in whole dollars. */
export interface SpendingLimits {
  monthly: number;
  perPurchase: number;
  /** Cash a day at ATMs. A card without this limit leaves it out. */
  cashDay?: number;
  /** The ids of the kinds of shop the card turns down. */
  blocked: string[];
}

/** One limit's words and range. */
export interface LimitField {
  label?: string;
  /** Said under the field. */
  hint?: string;
  min?: number;
  max?: number;
  /**
   * The amounts it takes, counted from `min`. A field with a `min` of its own
   * and no step takes any whole dollar.
   */
  step?: number;
}

/**
 * A field's range: the template's, or the bank's with its minimum held to the
 * maximum. The browser refuses an amount between steps, and counts them from
 * the minimum, so the bank's step goes only with the bank's minimum.
 */
function rangeOf(
  field: LimitField = {},
  min: number,
  max: number,
  step: number
) {
  const most = field.max ?? max;
  const least = field.min ?? Math.min(min, most);
  return {
    min: least,
    max: most,
    step: field.step ?? (field.min === undefined && least === min ? step : 1),
  };
}

export function LimitsDialog<Limits extends SpendingLimits>({
  limits: saved,
  most,
  kinds = [],
  intro = 'Purchases over a limit are declined. The month starts again on the 1st.',
  monthly,
  perPurchase,
  cashDay,
  overMonthly,
  kindsLabel = 'Turn these down',
  note = 'Set cash a day to 0 to turn it off.',
  onSave,
  onSaved,
  onClose,
}: {
  /** What's saved now. Without `cashDay`, the dialog doesn't ask for it. */
  limits: Limits;
  /** The highest a month or a purchase may go, unless a field's `max` says. */
  most: number;
  /** The kinds of shop the card can turn down. With none, it doesn't ask. */
  kinds?: readonly {
    id: Limits['blocked'][number];
    name: string;
    /** What else holds for it now, such as a trip that opens it. */
    note?: string;
  }[];
  /** The line under the title. */
  intro?: ReactNode;
  monthly?: LimitField;
  perPurchase?: LimitField;
  cashDay?: LimitField;
  /**
   * Said under the purchase limit while it's over the month's, which then
   * can't be saved. Without it, the API's own check answers.
   */
  overMonthly?: string;
  kindsLabel?: string;
  /** The small line at the foot, shown when the dialog asks for cash a day. */
  note?: ReactNode;
  /** Saves the limits, and rejects with what to say when it can't. */
  onSave: (limits: Limits) => Promise<unknown>;
  /** Called once they're saved and the page's figures have loaded again. */
  onSaved: () => void;
  onClose: () => void;
}) {
  const { busy, error, run } = useChange();
  const [limits, setLimits] = useState(saved);
  const change = (more: Partial<SpendingLimits>) =>
    setLimits(was => ({ ...was, ...more }));
  const over = overMonthly !== undefined && limits.perPurchase > limits.monthly;
  const asksCash = limits.cashDay !== undefined;
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (over) {
      document.getElementById('card-limits-purchase')?.focus();
      return;
    }
    if (await run(() => onSave(limits))) onSaved();
  };
  return (
    <AccountDialog
      icon="sliders"
      title="Spending limits"
      intro={intro}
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
          label={monthly?.label ?? 'A month, in dollars'}
          message={monthly?.hint}
          {...rangeOf(monthly, 200, most, 100)}
          value={limits.monthly}
          onChange={value => change({ monthly: value })}
        />
        <Columns>
          <Column sizeTablet={asksCash ? 'half' : undefined}>
            <Numberinput
              id="card-limits-purchase"
              label={perPurchase?.label ?? 'Each purchase'}
              message={over ? overMonthly : perPurchase?.hint}
              messageColor={over ? 'danger' : undefined}
              aria-invalid={over || undefined}
              {...rangeOf(perPurchase, 50, most, 50)}
              value={limits.perPurchase}
              onChange={value => change({ perPurchase: value })}
            />
          </Column>
          {asksCash && (
            <Column sizeTablet="half">
              <Numberinput
                label={cashDay?.label ?? 'Cash a day, at ATMs'}
                message={cashDay?.hint}
                {...rangeOf(cashDay, 0, 500, 20)}
                value={limits.cashDay}
                onChange={value => change({ cashDay: value })}
              />
            </Column>
          )}
        </Columns>
        {kinds.length > 0 && (
          <Checkboxes
            label={kindsLabel}
            value={limits.blocked}
            onChange={blocked => change({ blocked })}
          >
            {kinds.map(({ id, name, note: now }) => (
              <CheckboxCard
                key={id}
                value={id}
                title={name}
                description={now}
              />
            ))}
          </Checkboxes>
        )}
        {asksCash && note && (
          <Paragraph textSize="7" textColor="grey" mt="3">
            {note}
          </Paragraph>
        )}
      </form>
    </AccountDialog>
  );
}
