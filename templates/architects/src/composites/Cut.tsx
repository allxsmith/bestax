import { CUTS } from '../drawings/cuts.tsx';
import type { Project } from '../projects.ts';

/** A slice through the middle, with how high it is. */
export const Cut = ({ project }: { project: Project }) => {
  const { id, name, wide, high, cut } = project;
  const edge = wide * 0.11;
  const text = (19 / 616) * (wide + edge * 2);
  const right = wide + edge / 2;
  return (
    <svg
      viewBox={`${-edge} ${-high - edge} ${wide + edge * 2} ${high + edge + 1}`}
      className="plan"
      role="img"
      aria-label={`${name}, cut down the middle. ${cut}`}
    >
      {CUTS[id]}
      <path className="cut" d={`M${-edge} 0H${wide + edge}`} />
      <path
        className="line is-thin"
        d={`M${right} 0V${-high}M${right - edge / 5} ${-high}h${edge / 2.5}`}
      />
      <text
        x={wide + edge}
        y={-high - text * 0.6}
        fontSize={text}
        textAnchor="end"
      >
        {high} ft
      </text>
    </svg>
  );
};
