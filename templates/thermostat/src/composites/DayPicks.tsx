import { ToggleButton } from '@allxsmith/bestax-bulma';
import { WEEKDAYS } from '../stat/time';

/** The seven days as presses, any number of them on. One can be fixed on. */
export const DayPicks = ({
  label,
  days,
  fixed,
  onChange,
}: {
  label: string;
  days: readonly number[];
  fixed?: number;
  onChange: (days: number[]) => void;
}) => (
  <div role="group" aria-label={label} className="day-picks">
    {WEEKDAYS.map((name, day) => {
      const isOn = days.includes(day);
      return (
        <ToggleButton
          key={name}
          color="primary"
          aria-label={name}
          pressed={isOn}
          aria-disabled={day === fixed || undefined}
          onPressedChange={() =>
            day !== fixed &&
            onChange(isOn ? days.filter(one => one !== day) : [...days, day])
          }
        >
          {name[0]}
        </ToggleButton>
      );
    })}
  </div>
);
