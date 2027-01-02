/** The demo's store: a made-up day, and what a visitor changes, kept in this browser. */
import { ALERTS, COUNTS, PAST, SOURCES, WATCHES } from './logs';
import type { LogStore } from './store';

const KEY = 'owlbarrow';

interface Kept {
  /** The alerts and the silences the visitor took. */
  alerts: string[];
  silences: string[];
  /** How alerts ended, or null for one that was opened again. */
  ended: Record<string, string | null>;
}

// What's changed, for a browser that keeps nothing.
let held: Kept = { alerts: [], silences: [], ended: {} };
// Whether the last change couldn't be stored, so what's stored is older.
let isStuck = false;

const strings = (value: unknown) =>
  Array.isArray(value) ? value.filter(one => typeof one === 'string') : [];

function read(): Kept {
  if (isStuck) return held;
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!kept || typeof kept !== 'object') return held;
    const { alerts, silences, ended } = kept as Record<string, unknown>;
    return {
      alerts: strings(alerts),
      silences: strings(silences),
      ended: Object.fromEntries(
        Object.entries(ended && typeof ended === 'object' ? ended : {}).filter(
          ([, one]) => one === null || typeof one === 'string'
        )
      ),
    };
  } catch {
    return held;
  }
}

function keep(change: Partial<Kept>) {
  held = { ...read(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(held));
    isStuck = false;
  } catch {
    isStuck = true;
    // Storage is blocked or full, so it lasts as long as the page.
  }
}

const withOr = (list: string[], id: string, isIn: boolean) => [
  ...list.filter(one => one !== id),
  ...(isIn ? [id] : []),
];

export const browserStore: LogStore = {
  async sources() {
    return SOURCES;
  },
  async counts(source) {
    return COUNTS.get(source) ?? [];
  },
  async watches() {
    return WATCHES;
  },
  async alerts() {
    const { alerts, ended } = read();
    return ALERTS.map(alert => ({
      ...alert,
      who: alerts.includes(alert.id) ? 'me' : alert.had,
      ended: Object.hasOwn(ended, alert.id) ? ended[alert.id]! : alert.ended,
    }));
  },
  async pastSilences() {
    return PAST;
  },
  async taken() {
    return read().silences;
  },
  async takeAlert(id, isTaken) {
    keep({ alerts: withOr(read().alerts, id, isTaken) });
  },
  async closeAlert(id, ended) {
    keep({ ended: { ...read().ended, [id]: ended } });
  },
  async takeSilence(source, isTaken) {
    keep({ silences: withOr(read().silences, source, isTaken) });
  },
};
