/** Reads the whole store. */
import { dayOf, type SourceDay } from './day';
import type { Alert, LogStore, PastSilence, Watch } from './store';

export interface Read {
  days: SourceDay[];
  watches: Watch[];
  alerts: Alert[];
  past: PastSilence[];
  taken: string[];
}

export async function readAll(store: LogStore): Promise<Read> {
  const [sources, watches, alerts, past, taken] = await Promise.all([
    store.sources(),
    store.watches(),
    store.alerts(),
    store.pastSilences(),
    store.taken(),
  ]);
  const days = await Promise.all(
    sources.map(async source => dayOf(source, await store.counts(source.id)))
  );
  return { days, watches, alerts, past, taken };
}
