import {
  Control,
  Field,
  Icon,
  IconButton,
  Select,
} from '@allxsmith/bestax-bulma';
import { weekOf } from '../data/season';

/**
 * The whole season or one of its weeks: the week before, the week after, or
 * any from the list. The arrows stay in the tab order at the ends, where they
 * do nothing, so the keyboard isn't dropped on the last press. From the whole
 * season, the one before is the last week.
 */
export function WeekPicker({
  weeks,
  week,
  onChange,
}: {
  weeks: number;
  week: number | null;
  onChange: (week: number | null) => void;
}) {
  const arrow = (by: -1 | 1, name: string) => {
    const next = (week ?? weeks) + by;
    const isOver = next < 0 || next >= weeks;
    return (
      <Control>
        <IconButton
          icon={<Icon name={by < 0 ? 'chevron-left' : 'chevron-right'} />}
          aria-label={name}
          aria-disabled={isOver || undefined}
          onClick={() => {
            if (!isOver) onChange(next);
          }}
        />
      </Control>
    );
  };
  return (
    <Field hasAddons className="stepper" mb="0">
      {arrow(-1, 'The week before')}
      <Select
        aria-label="Week"
        value={week === null ? '' : String(week)}
        onChange={({ target }) =>
          onChange(target.value === '' ? null : Number(target.value))
        }
      >
        <option value="">The whole season</option>
        {Array.from({ length: weeks }, (_, index) => (
          <option key={index} value={index}>
            {weekOf(index)}
          </option>
        ))}
      </Select>
      {arrow(1, 'The week after')}
    </Field>
  );
}
