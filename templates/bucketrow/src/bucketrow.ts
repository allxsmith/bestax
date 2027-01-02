import { useState } from 'react';
import { useRouteLoaderData, useSearchParams } from 'react-router';
import { incidentStore, type Reader } from './incidents.ts';
import { EVERYONE, hang, latestOf } from './telling.ts';

/** Reads the incident tool once, before the first page shows. */
export const loadIncidents = async () =>
  (await incidentStore.incidents()).map(hang);

/** Every incident, the newest first. */
export const useIncidents = () =>
  useRouteLoaderData<typeof loadIncidents>('incidents')!;

/** The incident the first three pages are about. */
export const useLatest = () => latestOf(useIncidents());

const KEPT = 'bucketrow-reader';

const isReader = (value: unknown): value is Reader =>
  EVERYONE.includes(value as Reader);

/** Who it was told for last time, which a visitor's storage may refuse. */
function keptReader(): Reader {
  try {
    const kept = localStorage.getItem(KEPT);
    if (isReader(kept)) return kept;
  } catch {
    // Storage is blocked, so it starts with responders.
  }
  return 'responders';
}

/**
 * Who the incident is told for and the moment picked on the row. Both are in
 * the address, so a link shows the same telling, and this browser remembers
 * who it was for.
 */
export function useTelling() {
  const [params, setParams] = useSearchParams();
  const [kept, setKept] = useState(keptReader);
  const asked = params.get('for');
  const reader = isReader(asked) ? asked : kept;
  const picked = params.get('moment');
  const change = (to: Record<string, string>) =>
    setParams(to, { replace: true, preventScrollReset: true });
  return {
    reader,
    picked,
    setReader: (next: Reader) => {
      setKept(next);
      try {
        localStorage.setItem(KEPT, next);
      } catch {
        // As above, so it lasts as long as the address does.
      }
      change(picked ? { for: next, moment: picked } : { for: next });
    },
    /**
     * Picks a moment, or lets go of the one that's picked. A tap only picks,
     * since it opens the moment's card too, and that may be to read it again.
     */
    pick: (key: string) =>
      change(
        key === picked && window.matchMedia('(hover: hover)').matches
          ? { for: reader }
          : { for: reader, moment: key }
      ),
  };
}
