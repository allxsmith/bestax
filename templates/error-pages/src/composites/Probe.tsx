import { OpsSky } from '../scenes/ops-sky';

/**
 * An error page's picture. It stands in for the signal-probe scene, which
 * isn't in the scene library yet: when it is, this is the one file to change.
 */
export function Probe({
  palette,
  seed,
}: {
  palette: 'night' | 'aurora' | 'dusk' | 'ember';
  seed: number;
}) {
  return <OpsSky fit="cover" palette={palette} seed={seed} />;
}
