import { Icon, IconButton, Span, classNames } from '@allxsmith/bestax-bulma';
import { holdFocus } from './useFocusKept';

/**
 * A number with a button either side. A button at its limit stays where the
 * keyboard left it and does nothing, where a disabled one would drop the focus.
 */
export function Stepper({
  label,
  less,
  more,
  value,
  text,
  min,
  max,
  onChange,
  className,
}: {
  /** What's being set, such as "Booking, hours a week". */
  label: string;
  less: string;
  more: string;
  value: number;
  /** The value as it's shown. */
  text: string;
  min: number;
  max: number;
  onChange: (value: number) => void;
  className?: string;
}) {
  const button = (name: string, icon: string, next: number) => {
    const isOut = next < min || next > max;
    return (
      <IconButton
        aria-label={name}
        aria-disabled={isOut || undefined}
        icon={<Icon name={icon} size="small" />}
        onClick={event => {
          holdFocus(event);
          if (!isOut) onChange(next);
        }}
      />
    );
  };
  return (
    <div
      role="group"
      aria-label={label}
      className={classNames('stepper', className)}
    >
      {button(less, 'minus', value - 1)}
      <Span className="stepper-value">{text}</Span>
      {button(more, 'plus', value + 1)}
    </div>
  );
}
