import { Icon, IconButton } from '@allxsmith/bestax-bulma';
import { useWords } from '../data/words';

/** A temperature with a press to lower it and one to raise it. */
export function Stepper({
  label,
  value,
  onChange,
  low,
  high,
  isApart = false,
  isBig = false,
}: {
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
  const press = (by: number) =>
    onChange(Math.min(high, Math.max(low, next(by))));
  return (
    <div
      role="group"
      aria-label={label}
      className={`stepper${isBig ? ' is-big' : ''}`}
    >
      <IconButton
        icon={<Icon name="chevron-down" />}
        aria-label="One degree lower"
        disabled={value <= low}
        onClick={() => press(-1)}
      />
      <output className="figure">
        {isApart ? apart(value) : degrees(value)}
      </output>
      <IconButton
        icon={<Icon name="chevron-up" />}
        aria-label="One degree higher"
        disabled={value >= high}
        onClick={() => press(1)}
      />
    </div>
  );
}
