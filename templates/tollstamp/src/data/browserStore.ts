/** The demo's store: made-up releases, and what a visitor does, kept in this browser. */
import { ME } from '../blocks/skelderby-world';
import { stateOf } from './passport';
import { CHECKS, RELEASES } from './releases';
import type { Release, ReleaseStore } from './store';

const KEY = 'tollstamp';

interface Kept {
  /** The boxes the visitor stamped, and when, by release and check. */
  stamps: Record<string, string>;
  /** When the visitor sent a release. */
  sent: Record<string, string>;
}

// What's changed, for a browser that keeps nothing.
let held: Kept = { stamps: {}, sent: {} };
// Whether the last change couldn't be stored, so what's stored is older.
let isStuck = false;

/** The moments in an object that may be anything. */
const moments = (value: unknown) =>
  Object.fromEntries(
    Object.entries(value && typeof value === 'object' ? value : {}).filter(
      ([, one]) => typeof one === 'string' && !Number.isNaN(Date.parse(one))
    )
  ) as Record<string, string>;

function read(): Kept {
  if (isStuck) return held;
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!kept || typeof kept !== 'object') return held;
    const { stamps, sent } = kept as Record<string, unknown>;
    return { stamps: moments(stamps), sent: moments(sent) };
  } catch {
    return held;
  }
}

function keep(next: Kept) {
  held = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(held));
    isStuck = false;
  } catch {
    isStuck = true;
    // Storage is blocked or full, so it lasts as long as the page.
  }
}

const own = (kept: Record<string, string>, id: string) =>
  Object.hasOwn(kept, id) ? new Date(kept[id]!) : null;

/** The demo's releases with what the visitor did to them. */
const now = (kept: Kept): Release[] =>
  RELEASES.map(release => {
    const mine = release.asked.flatMap(({ check, who, says, proof }) => {
      const at = own(kept.stamps, `${release.id} ${check}`);
      return at ? [{ check, by: who, at, says, proof }] : [];
    });
    const next = { ...release, stamps: [...release.stamps, ...mine] };
    const sent = own(kept.sent, release.id);
    return sent && stateOf(CHECKS, next) === 'cleared'
      ? { ...next, left: sent, sentBy: ME.name }
      : next;
  });

/** A release's state as kept, which another tab may have changed. */
const stateIn = (kept: Kept, id: string) => {
  const release = now(kept).find(one => one.id === id);
  return release && stateOf(CHECKS, release);
};

export const browserStore: ReleaseStore = {
  async checks() {
    return CHECKS;
  },
  async releases() {
    return now(read());
  },
  async stamp(release, { check, at }) {
    const kept = read();
    const sent = { ...kept.sent };
    if (stateIn(kept, release) === 'left') throw new Error('It has left.');
    // Sent once and short since, it waits to be sent again.
    delete sent[release];
    keep({
      stamps: { ...kept.stamps, [`${release} ${check}`]: at.toISOString() },
      sent,
    });
  },
  async unstamp(release, check) {
    const kept = read();
    if (stateIn(kept, release) === 'left') throw new Error('It has left.');
    const stamps = { ...kept.stamps };
    delete stamps[`${release} ${check}`];
    keep({ ...kept, stamps });
  },
  async send(release, at) {
    const kept = read();
    if (stateIn(kept, release) !== 'cleared') throw new Error('It can’t go.');
    keep({ ...kept, sent: { ...kept.sent, [release]: at.toISOString() } });
  },
  async startOver() {
    keep({ stamps: {}, sent: {} });
  },
};
