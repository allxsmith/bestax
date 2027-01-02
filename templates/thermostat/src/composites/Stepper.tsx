import type { Ref } from 'react';
import { Icon, IconButton } from '@allxsmith/bestax-bulma';
import { useWords } from '../data/words';

/** A temperature with a press to lower it and one to raise it. */
export function Stepper({
  ref,
  label,
  value,
  onChange,
  low,
  high,
  isApart = false,
  isBig = false,
}: {
  /** The group, which takes the focus from a button beside it that goes. */
  ref?: Ref<HTMLDivElement>;
  /** What it sets, such as "Kitchen’s target". */
  label: string;
  /** °F, whatever it's written in. */
  value: number;
  onChange: (next: number) => void;
  low: number;
  high: number;
  /** A difference between two temperatures, and not one itself. */
  isApart?: boolean;
  isBig?: boolean;
}) {
  const { apart, degrees, turn, widen } = useWords();
  const next = (by: number) => (isApart ? widen : turn)(value, by);
  // At a limit a button stays one that can have the focus, and does nothing:
  // `disabled` would drop the focus of whoever is pressing it.
  const isLow = value <= low;
  const isHigh = value >= high;
  const press = (by: number) => {
    if (by < 0 ? isLow : isHigh) return;
    onChange(Math.min(high, Math.max(low, next(by))));
  };
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="group"
      aria-label={label}
      className={`stepper${isBig ? ' is-big' : ''}`}
    >
      <IconButton
        icon={<Icon name="chevron-down" />}
        aria-label="One degree lower"
        aria-disabled={isLow || undefined}
        onClick={() => press(-1)}
      />
      <output className="figure">
        {isApart ? apart(value) : degrees(value)}
      </output>
      <IconButton
        icon={<Icon name="chevron-up" />}
        aria-label="One degree higher"
        aria-disabled={isHigh || undefined}
        onClick={() => press(1)}
      />
    </div>
  );
}
