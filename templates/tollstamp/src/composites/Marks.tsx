/** A release's checks as a row of small boxes, for a list of releases. */
import { stampOf } from '../data/passport';
import type { Check, Release } from '../data/store';

export type Kind = 'stamped' | 'waived' | 'turned back' | 'no stamp yet';

/** One box. Each state has a mark of its own as well as its color. */
export const Mini = ({ kind }: { kind: Kind }) => (
  <svg
    viewBox="0 0 28 28"
    aria-hidden="true"
    className={`mini is-${kind.replaceAll(' ', '-')}`}
  >
    <rect x="1" y="1" width="26" height="26" rx="4" />
    {kind === 'stamped' && <path d="M8 14.5L12.5 19L20.5 10" />}
    {kind === 'waived' && <path d="M8 20L20 8" />}
    {kind === 'turned back' && <path d="M8 8L20 20M20 8L8 20" />}
  </svg>
);

export function Marks({
  checks,
  release,
}: {
  checks: Check[];
  release: Release;
}) {
  const list = checks.map(check => {
    const stamp = stampOf(release, check.id);
    const kind: Kind = !stamp
      ? 'no stamp yet'
      : stamp.waiver
        ? 'waived'
        : stamp.hasFailed
          ? 'turned back'
          : 'stamped';
    return { check, kind };
  });
  return (
    <span
      className="minis"
      role="img"
      aria-label={list
        .map(({ check, kind }) => `${check.name}: ${kind}`)
        .join('. ')}
    >
      {list.map(({ check, kind }) => (
        <Mini key={check.id} kind={kind} />
      ))}
    </span>
  );
}
