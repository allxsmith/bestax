import type { Round } from './day.ts';

/** How many stops' worth of driving home from the last one comes to. */
const HOME = 4.2;

/**
 * What the van has left in the battery or the tank, and what the rest of the
 * round takes, in percent. The figures are made up from its miles.
 */
export function rangeOf({ van, stops, reached }: Round) {
  const aMile = van.power === 'Electric' ? 1 : 0.5;
  const used = (reached * van.spread + 21.6) * aMile;
  const needed = ((stops.length - reached) * van.spread + HOME) * aMile;
  return {
    name: van.power === 'Electric' ? 'Charge' : 'Fuel',
    left: Math.round(100 - used),
    needed: Math.round(needed),
  };
}
