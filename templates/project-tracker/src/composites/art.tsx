import type { Person } from '../board';

/** Three books on a plank, the mark beside the name. */
export const Mark = () => (
  <svg viewBox="0 0 40 40" width={34} height={34} aria-hidden="true">
    <rect x={4} y={5} width={8} height={26} rx={1.5} fill="#2f4fa3" />
    <rect x={13} y={10} width={6} height={21} rx={1.5} fill="#e5a823" />
    <path d="M21.5 12.6l6.6-2 6 19.4-6.6 2z" fill="#c8402f" />
    <rect
      x={1}
      y={31}
      width={38}
      height={5}
      rx={1.5}
      fill="var(--tallshelf-wood-low)"
    />
  </svg>
);

/** Somebody's initials on their color. */
export const Face = ({
  person,
  size = 30,
}: {
  person: Person;
  size?: number;
}) => (
  <span
    className="face"
    style={{ width: size, height: size, background: person.color }}
    title={person.name}
    aria-hidden="true"
  >
    {person.initials}
  </span>
);

/** The plank books stand on. */
export const Plank = () => <div className="plank" aria-hidden="true" />;

/** It stands where the days run out. */
export const Bookend = ({ height }: { height: number }) => (
  <svg
    className="bookend"
    width={26}
    height={height}
    viewBox={`0 0 26 ${height}`}
    aria-hidden="true"
  >
    <path
      d={`M1 ${height}V22a18 18 0 0 1 18-18h3a3 3 0 0 1 3 3v${height - 7}z`}
      fill="var(--tallshelf-steel)"
    />
    <path
      d={`M7 ${height - 14}V26a12 12 0 0 1 12-12`}
      fill="none"
      stroke="#fff"
      strokeOpacity={0.35}
      strokeWidth={2}
    />
    <circle cx={14} cy={60} r={5} fill="var(--tallshelf-wall)" />
  </svg>
);

/** What doesn't fit is stacked on it. */
export const Stool = ({ width }: { width: number }) => (
  <svg width={width} height={96} className="stool" aria-hidden="true">
    <rect width={width} height={13} rx={4} fill="var(--tallshelf-wood)" />
    <rect
      y={9}
      width={width}
      height={4}
      rx={2}
      fill="var(--tallshelf-wood-low)"
    />
    <path
      d={`M24 13l-10 83h10l10-83zM${width - 24} 13l10 83h-10l-10-83z`}
      fill="var(--tallshelf-wood-edge)"
    />
    <path
      d={`M27 56h${width - 54}v8h-${width - 54}z`}
      fill="var(--tallshelf-wood-low)"
    />
  </svg>
);
