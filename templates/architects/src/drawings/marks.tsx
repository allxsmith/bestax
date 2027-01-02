import type { Person } from '../site.ts';

/** Eavesholt's mark: two roofs, and a light on in one. */
export const Mark = () => (
  <svg viewBox="0 0 40 34" width="40" height="34" aria-hidden className="mark">
    <path d="M3 31V15L17 4V31z" />
    <path d="M17 31V13L31 19V31z" className="is-lit" />
    <path d="M0 31.5H40" />
  </svg>
);

const ROOFS: Record<Person['roof'], string> = {
  slope: 'M2 58V30L55 6V58z',
  arch: 'M2 58V22Q40-4 80 22V58z',
  peaks: 'M2 58V28L21 6 41 28 61 6 80 28V58z',
  flat: 'M2 58V26L80 8V58z',
  steps: 'M2 58V34H50V12H80V58z',
};

/** A roof for each person, dashed for the one who isn't finished yet. */
export const Roof = ({ roof }: { roof: Person['roof'] }) => (
  <svg viewBox="0 0 82 60" className={`roof is-${roof}`} aria-hidden>
    <path d={ROOFS[roof]} />
  </svg>
);
