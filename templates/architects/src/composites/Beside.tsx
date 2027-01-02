import { FLOOR_HIGH, type Size } from '../costs.ts';
import { FRONTS } from '../drawings/fronts.tsx';
import { Feet, Person, Tree } from '../drawings/parts.tsx';
import { count } from '../format.ts';
import { BESIDE } from '../projects.ts';
import { PHONE, useIsUnder } from './useIsUnder.ts';

/** Under its building, or at the right edge when that leaves no room for it. */
const at = (feet: number, long: number) => ({
  insetInlineStart: `min(${(feet / long) * 100}%, 100% - 9em)`,
});

/**
 * The visitor's building, dashed, beside one that's been built, at one scale.
 * `long` is how many feet to show, or more if theirs needs it.
 */
export function Beside({ size, long }: { size: Size; long: number }) {
  // Room on the left for the height, which takes more feet on a small drawing.
  const isNarrow = useIsUnder(PHONE);
  const start = isNarrow ? Math.max(14, size.wide * 0.22) : 10;
  const high = size.floors * FLOOR_HIGH;
  const house = start + size.wide + 16;
  const shown = Math.max(long, house + BESIDE.wide + 4);
  const top = Math.max(34, high + 6);
  const levels = [20, 40].filter(feet => feet < top - 3);
  return (
    <div
      className="beside"
      role="img"
      aria-label={`Yours, ${size.wide} feet wide and about ${high} high, on ${count(size.floors, 'floor')}, beside ${BESIDE.name}, ${BESIDE.wide} feet wide and ${BESIDE.high} high.`}
    >
      <div className="on-ground">
        <Feet long={shown} top={top}>
          {levels.map(feet => (
            <path
              key={feet}
              className="height-line"
              d={`M0 ${-feet}H${shown}`}
            />
          ))}
          <g className="yours" transform={`translate(${start} 0)`}>
            <rect y={-high} width={size.wide} height={high} />
            {Array.from({ length: size.floors - 1 }, (_, floor) => (
              <path
                key={floor}
                d={`M0 ${-(floor + 1) * FLOOR_HIGH}H${size.wide}`}
              />
            ))}
          </g>
          <Person x={start + size.wide + 6} />
          <Person x={start + size.wide + 8.5} isTurned />
          <g transform={`translate(${house} 0)`}>{FRONTS[BESIDE.id]}</g>
          {house + BESIDE.wide + 20 < shown && (
            <Tree x={house + BESIDE.wide + 12} />
          )}
        </Feet>
        {levels.map(feet => (
          <span
            key={feet}
            className="height-name"
            style={{ insetBlockEnd: `${(feet / top) * 100}%` }}
          >
            {feet} ft
          </span>
        ))}
      </div>
      <div className="beside-names">
        <strong style={at(start, shown)}>Yours</strong>
        <strong style={at(house, shown)}>{BESIDE.name}</strong>
      </div>
    </div>
  );
}
