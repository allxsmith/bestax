/** The demo's store: made-up releases, and what a visitor does, kept in this browser. */
import { CHECKS, RELEASES } from './releases';
import type { ReleaseStore } from './store';

const KEY = 'tollstamp';

interface Kept {
  /** The boxes the visitor stamped, and when, by release and check. */
  stamps: Record<string, string>;
  /** When the visitor sent a release. */
  sent: Record<string, string>;
}

// What's changed, for a browser that keeps nothing.
let held: Kept = { stamps: {}, sent: {} };

/** The moments in an object that may be anything. */
const moments = (value: unknown) =>
  Object.fromEntries(
    Object.entries(value && typeof value === 'object' ? value : {}).filter(
      ([, one]) => typeof one === 'string' && !Number.isNaN(Date.parse(one))
    )
  ) as Record<string, string>;

function read(): Kept {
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
  } catch {
    // Storage is blocked, so it lasts as long as the page.
  }
}

const own = (kept: Record<string, string>, id: string) =>
  Object.hasOwn(kept, id) ? new Date(kept[id]!) : null;

export const browserStore: ReleaseStore = {
  async checks() {
    return CHECKS;
  },
  async releases() {
    const kept = read();
    return RELEASES.map(release => {
      const mine = release.asked.flatMap(({ check, who, says, proof }) => {
        const at = own(kept.stamps, `${release.id} ${check}`);
        return at ? [{ check, by: who, at, says, proof }] : [];
      });
      const stamps = [...release.stamps, ...mine];
      const sent = own(kept.sent, release.id);
      // One that lost a stamp since can't have left.
      const hasLeft = sent && stamps.length === CHECKS.length;
      return {
        ...release,
        stamps,
        left: hasLeft ? sent : release.left,
        sentBy: hasLeft ? release.asked[0]!.who : release.sentBy,
      };
    });
  },
  async stamp(release, { check, at }) {
    const kept = read();
    keep({
      ...kept,
      stamps: { ...kept.stamps, [`${release} ${check}`]: at.toISOString() },
    });
  },
  async unstamp(release, check) {
    const kept = read();
    const stamps = { ...kept.stamps };
    delete stamps[`${release} ${check}`];
    keep({ ...kept, stamps });
  },
  async send(release, at) {
    const kept = read();
    keep({ ...kept, sent: { ...kept.sent, [release]: at.toISOString() } });
  },
  async startOver() {
    keep({ stamps: {}, sent: {} });
  },
};
