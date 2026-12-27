// What the dashboard is on: a site, narrowed to a region or a kind of
// content by the page's variables, and what its paths were asked for at each
// moment its panels draw.
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useVariables } from './blocks/dashboard-frame';
import { useMoments, type Moments } from './blocks/dashboard-shell';
import { CONTENT, REGIONS, SITES } from './data/sites.ts';
import {
  alertRules,
  samplesOf,
  shownOf,
  visitorsIn,
  type PathSample,
  type Shown,
} from './data/traffic.ts';

/** The choice that narrows nothing, for a region or a kind of content. */
export const ALL = 'All';

interface TrafficState {
  shown: Shown;
  rules: ReturnType<typeof alertRules>;
  set: ReturnType<typeof useVariables<'site' | 'region' | 'content'>>['set'];
  moments: Moments;
  /** Every path at each of the moments, oldest first. */
  samples: PathSample[][];
  /** Every path at any moment, in milliseconds. */
  sampleAt: (time: number) => PathSample[];
  /** Visitors at any moment, whatever kind of content is on show. */
  visitorsAt: (time: number) => number;
  /** The time of the newest figures. */
  at: number;
}

const TrafficContext = createContext<TrafficState | null>(null);

export function useTraffic(): TrafficState {
  const state = useContext(TrafficContext);
  if (!state) throw new Error('useTraffic needs a TrafficProvider around it.');
  return state;
}

export function TrafficProvider({ children }: { children: ReactNode }) {
  const { values, set } = useVariables({
    site: SITES[0].id,
    region: ALL,
    content: ALL,
  });
  const moments = useMoments();
  // The address can hold anything, so a choice there isn't counts as none.
  const shown = useMemo(
    () =>
      shownOf(
        SITES.find(({ id }) => id === values.site) ?? SITES[0],
        REGIONS.find(({ id }) => id === values.region)?.id ?? null,
        CONTENT.find(({ id }) => id === values.content)?.id ?? null
      ),
    [values.site, values.region, values.content]
  );
  const state = useMemo(() => {
    const at = moments.times[moments.times.length - 1];
    const sampleAt = samplesOf(shown);
    const siteAt = samplesOf({ ...shown, paths: shown.site.paths });
    return {
      shown,
      rules: alertRules(shown, at),
      set,
      moments,
      samples: moments.times.map(sampleAt),
      sampleAt,
      visitorsAt: (time: number) => visitorsIn(siteAt(time)),
      at,
    };
  }, [shown, set, moments]);
  return (
    <TrafficContext.Provider value={state}>{children}</TrafficContext.Provider>
  );
}
