import type { Ref } from 'react';
import {
  Control,
  Field,
  Icon,
  IconButton,
  Select,
} from '@allxsmith/bestax-bulma';

export interface Step {
  value: number;
  label: string;
}

/**
 * One of a run of days or half hours: the one before, the one after, or any
 * from the list. The arrows stay in the tab order at the ends, where they do
 * nothing, so the keyboard isn't dropped on the last press.
 */
export function Stepper({
  label,
  before,
  after,
  steps,
  value,
  onChange,
  listRef,
}: {
  label: string;
  before: string;
  after: string;
  /** In order, the earliest first. */
  steps: Step[];
  value: number;
  onChange: (value: number) => void;
  listRef?: Ref<HTMLSelectElement>;
}) {
  const place = steps.findIndex(step => step.value === value);
  const arrow = (by: -1 | 1, name: string) => {
    const next = steps[place + by];
    return (
      <Control>
        <IconButton
          icon={<Icon name={by < 0 ? 'chevron-left' : 'chevron-right'} />}
          aria-label={name}
          aria-disabled={next ? undefined : true}
          onClick={() => {
            if (next) onChange(next.value);
          }}
        />
      </Control>
    );
  };
  return (
    <Field hasAddons className="stepper" mb="0">
      {arrow(-1, before)}
      <Select
        ref={listRef}
        aria-label={label}
        value={String(value)}
        onChange={event => onChange(Number(event.target.value))}
      >
        {steps.map(step => (
          <option key={step.value} value={step.value}>
            {step.label}
          </option>
        ))}
      </Select>
      {arrow(1, after)}
    </Field>
  );
}
