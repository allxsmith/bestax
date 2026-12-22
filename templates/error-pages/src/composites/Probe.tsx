import { SignalProbe } from '../scenes/signal-probe';

/**
 * An error page's picture, a probe calling out over a quiet world. This is
 * the one place the error pages name their scene, so another swaps in here.
 */
export function Probe({
  palette,
  seed,
}: {
  palette: 'night' | 'aurora' | 'dusk' | 'ember';
  seed: number;
}) {
  return <SignalProbe fit="cover" palette={palette} seed={seed} />;
}
