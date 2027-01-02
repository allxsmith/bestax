import { team, type TeamId } from '../blocks/skelderby-world';
import { FEWEST, MOST } from '../data/plan';
import { Stepper } from './Stepper';
import { useDesk } from './desk';

/** A team's hours a week, by the hour. */
export function HoursStepper({ id }: { id: TeamId }) {
  const { hours, setHours } = useDesk();
  const { name } = team(id);
  return (
    <Stepper
      label={`${name}, hours a week`}
      less={`One hour less for ${name}`}
      more={`One hour more for ${name}`}
      value={hours[id]}
      text={`${hours[id]}h`}
      min={FEWEST}
      max={MOST}
      onChange={next => setHours(id, next)}
    />
  );
}
