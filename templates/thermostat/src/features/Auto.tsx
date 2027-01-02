/**
 * Auto: one setting that heats when a room is under its target, and cools when
 * it's a gap over it. This file is all of it. To do without, delete it and the
 * lines that import it.
 */
import { Row } from '../composites/Row';
import { Stepper } from '../composites/Stepper';
import { useWords } from '../data/words';

export const AUTO = { value: 'auto', label: 'Auto' } as const;

/** What Auto keeps a room between: it heats to the target, and cools over the gap. */
export const autoRange = (target: number, gap: number) => ({
  heatTo: target,
  coolOver: target + gap,
});

/** Under the target, what Auto does with it. */
export function AutoNote({ target, gap }: { target: number; gap: number }) {
  const { degrees } = useWords();
  const { heatTo, coolOver } = autoRange(target, gap);
  return (
    <p className="quiet target-note">
      Heats to {degrees(heatTo)}, cools over {degrees(coolOver)}.
    </p>
  );
}

/** The gap, among the limits on the Settings page. */
export const GapRow = ({
  gap,
  onChange,
}: {
  gap: number;
  onChange: (gap: number) => void;
}) => (
  <Row
    name="Gap between heat and cool"
    note="In Auto, so they don’t chase each other"
  >
    <Stepper
      label="Gap between heat and cool"
      value={gap}
      low={2}
      high={12}
      isApart
      onChange={onChange}
    />
  </Row>
);
