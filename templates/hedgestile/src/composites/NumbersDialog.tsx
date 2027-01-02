// A few figures in a window over the page: a goal, the budget's limits or what
// the plan assumes. Each has the range it may be in, and says so when it isn't.
import { useId } from 'react';
import { z } from 'zod';
import {
  Button,
  Icon,
  Input,
  Modal,
  StatusRegion,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';

export interface Figure {
  name: string;
  label: string;
  value: number;
  min: number;
  max: number;
  /** Dollars, a percentage, or a plain count such as an age. */
  unit: 'money' | 'percent' | 'count';
  help?: string;
}

const write = (amount: number) => amount.toLocaleString('en-US');
/** "1,200", "$1,200" and "1200" are one figure. */
const read = (text: string) => {
  const plain = text.replace(/[\s,$%]/g, '');
  return /^\d+(\.\d+)?$/.test(plain) ? Number(plain) : NaN;
};
const rangeOf = ({ min, max, unit }: Figure) => {
  const [least, most] = [min, max].map(amount =>
    unit === 'money'
      ? `$${write(amount)}`
      : unit === 'percent'
        ? `${write(amount)}%`
        : write(amount)
  );
  return `${unit === 'count' ? 'Enter a whole number' : 'Enter a figure'} from ${least} to ${most}`;
};
const textOf = ({ text }: { text: string }) => text;
const ICONS = { money: 'dollar-sign', percent: 'percent', count: undefined };

function NumbersForm({
  figures,
  note,
  onSave,
  onClose,
}: {
  figures: readonly Figure[];
  note?: string;
  onSave: (amounts: Record<string, number>) => void;
  onClose: () => void;
}) {
  const noteId = useId();
  const form = useForm({
    schema: z.object(
      Object.fromEntries(
        figures.map(figure => [
          figure.name,
          z
            .string()
            .transform(read)
            .refine(
              amount =>
                amount >= figure.min &&
                amount <= figure.max &&
                (figure.unit !== 'count' || Number.isInteger(amount)),
              rangeOf(figure)
            ),
        ])
      )
    ),
    defaultValues: Object.fromEntries(
      figures.map(({ name, value }) => [name, write(value)])
    ),
  });
  const { errors, submitCount } = form.formState;
  const wrong = figures.filter(({ name }) => errors[name]);
  const refusals =
    submitCount > 0 && wrong.length > 0
      ? [
          {
            id: String(submitCount),
            text: `Not saved. ${wrong.map(figure => `${figure.label}: ${rangeOf(figure)}`).join('. ')}.`,
          },
        ]
      : [];
  return (
    <Form form={form} onSubmit={onSave} aria-describedby={noteId}>
      {note && (
        <p id={noteId} className="is-quiet dialog-note">
          {note}
        </p>
      )}
      <div className={figures.length > 3 ? 'figures is-two' : 'figures'}>
        {figures.map(({ name, label, unit, help }) => (
          <Input
            key={name}
            bind={form.field(name)}
            label={label}
            inputMode={unit === 'count' ? 'numeric' : 'decimal'}
            autoComplete="off"
            iconLeft={ICONS[unit] ? <Icon name={ICONS[unit]} /> : undefined}
            message={help}
          />
        ))}
      </div>
      {/* A send that's refused moves the focus to the first field to fix,
          which says nothing when the focus is on it already. */}
      <StatusRegion items={refusals} describe={textOf} />
      <div className="form-actions">
        <FormSubmit color="primary">Save</FormSubmit>
        <Button type="button" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </Form>
  );
}

export function NumbersDialog({
  title,
  isOpen,
  onClose,
  ...rest
}: {
  title: string;
  figures: readonly Figure[];
  note?: string;
  isOpen: boolean;
  onSave: (amounts: Record<string, number>) => void;
  onClose: () => void;
}) {
  return (
    <Modal
      active={isOpen}
      onClose={onClose}
      modalCardTitle={title}
      type="card"
      portal
    >
      {isOpen && <NumbersForm {...rest} onClose={onClose} />}
    </Modal>
  );
}
