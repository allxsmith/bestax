import type { Place, Way } from '../inventory.ts';

export type Spot = [x: number, y: number];

/** The size of the drawing, across a page and down a phone. */
export const WIDE = { width: 900, height: 690 };
export const TALL = { width: 360, height: 712 };

/** Where each place lies, across a page and down a phone. */
const SPOTS: Record<string, { wide: Spot; tall: Spot }> = {
  outside: { wide: [60, 330], tall: [180, 30] },
  'gate-test': { wide: [292, 92], tall: [40, 206] },
  screens: { wide: [280, 226], tall: [108, 262] },
  builds: { wide: [300, 362], tall: [180, 206] },
  freight: { wide: [282, 494], tall: [252, 262] },
  tracker: { wide: [300, 626], tall: [320, 206] },
  ports: { wide: [510, 160], tall: [66, 392] },
  staff: { wide: [560, 358], tall: [184, 452] },
  boats: { wide: [516, 612], tall: [312, 386] },
  payments: { wide: [770, 96], tall: [46, 612] },
  bookings: { wide: [806, 256], tall: [134, 658] },
  crew: { wide: [804, 426], tall: [226, 612] },
  cargo: { wide: [754, 594], tall: [314, 658] },
};

/** How far a boardwalk bows to one side, so it keeps clear of the others. */
const BENDS: Record<string, number> = {
  'outside>gate-test': -26,
  'outside>screens': -14,
  'outside>builds': 12,
  'outside>freight': 20,
  'outside>tracker': 30,
  'gate-test>ports': -12,
  'screens>ports': 12,
  'ports>staff': -18,
  'builds>staff': 10,
  'freight>staff': 20,
  'freight>cargo': -46,
  'tracker>boats': 12,
  'staff>payments': -20,
  'staff>bookings': -10,
  'staff>crew': 12,
  'staff>cargo': 22,
};
const TALL_BENDS: Record<string, number> = { 'freight>cargo': 34 };

export function bendOf({ from, to }: Way, isTall: boolean) {
  const key = `${from}>${to}`;
  const bend = BENDS[key] ?? 0;
  return isTall ? (TALL_BENDS[key] ?? bend * 0.45) : bend;
}

/** How far over each kind of place lies, from the shore to the far side. */
const ACROSS = { outside: 0.07, edge: 0.32, inside: 0.6, data: 0.87 };

/**
 * Finds a spot for every place. With one it has no spot for, as from an
 * inventory of your own, it sets them all out in rows by kind.
 */
export function spotsFor(places: Place[], isTall: boolean): Map<string, Spot> {
  const { width, height } = isTall ? TALL : WIDE;
  const isKnown = places.every(({ id }) => id in SPOTS);
  return new Map(
    places.map(place => {
      if (isKnown)
        return [place.id, SPOTS[place.id]![isTall ? 'tall' : 'wide']];
      const row = places.filter(({ kind }) => kind === place.kind);
      const along = (row.indexOf(place) + 0.5) / row.length;
      const across = ACROSS[place.kind];
      return [
        place.id,
        isTall
          ? [along * width, across * height]
          : [across * width, along * height],
      ];
    })
  );
}
