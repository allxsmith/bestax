import { Switch } from '@allxsmith/bestax-bulma';
import { useSiftmere } from '../siftmere.tsx';
import type { Sieve } from '../sieves/index.ts';

/** Takes a sieve out of your own view, or puts it back. */
export function SieveSwitch({ sieve, isIn }: { sieve: Sieve; isIn: boolean }) {
  const { setIsIn } = useSiftmere();
  return (
    <Switch
      role="switch"
      className="sieve-switch"
      isRounded
      color="primary"
      checked={isIn}
      onChange={event => setIsIn(sieve.id, event.target.checked)}
      aria-label={`In your view: ${sieve.ask}`}
    >
      <span className="sieve-switch-text">In your view</span>
    </Switch>
  );
}
