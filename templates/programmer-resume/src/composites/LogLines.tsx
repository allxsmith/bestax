import type { Commit } from '../data/history';

/** The lines beside the log: work straight down, and what branches off it. */
export function LogLines({
  commits,
  row,
  lane,
}: {
  commits: Commit[];
  /** How tall each commit is. */
  row: number;
  /** How far a branch stands off. */
  lane: number;
}) {
  const x = (at: number) => 12 + (at ? lane : 0);
  const y = (index: number) => index * row + 26;
  const bend = (fromX: number, fromY: number, toX: number, toY: number) => {
    const middle = (fromY + toY) / 2;
    return `M${fromX} ${fromY}C${fromX} ${middle} ${toX} ${middle} ${toX} ${toY}`;
  };
  const on = (which: number) =>
    commits.flatMap(({ lane: each }, index) => (each === which ? [index] : []));
  const work = on(0);
  const below = (index: number) => work.find(each => each > index);
  const projects = on(1);
  const height = commits.length * row;
  const width = lane + 22;
  const root = projects.length > 0 ? below(projects.at(-1)!) : undefined;
  return (
    <svg
      className="log-lines"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      strokeWidth="4"
      aria-hidden="true"
    >
      <path
        className="is-lane-0"
        d={`M${x(0)} ${y(work[0]!)}V${y(work.at(-1)!)}`}
      />
      {root !== undefined && (
        <path
          className="is-lane-1"
          d={`${bend(x(0), y(root), x(1), y(projects.at(-1)!))}V${y(projects[0]!)}`}
        />
      )}
      {on(2).map(index => {
        const back = below(index);
        return (
          <path
            key={index}
            className="is-lane-2"
            d={`${bend(x(0), y(index - 1), x(2), y(index))}${back === undefined ? '' : bend(x(2), y(index), x(0), y(back))}`}
          />
        );
      })}
      {commits.map((commit, index) => (
        <circle
          key={commit.id}
          className={`is-lane-${commit.lane}`}
          cx={x(commit.lane)}
          cy={y(index)}
          r="8"
        />
      ))}
    </svg>
  );
}
