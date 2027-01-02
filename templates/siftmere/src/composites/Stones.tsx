import { useId, useMemo } from 'react';
import { rng, SEVERITIES, type Severity } from '../blocks/skelderby-world';
import type { Alert } from '../scanner.ts';
import { grayOf, heapUp, layIn, SIZES, type Placed } from './lay.ts';
import { useArrivals } from './useArrivals.ts';

const Stone = ({ x, y, r, color, turn }: Omit<Placed, 'id'>) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <ellipse rx={r * 1.12} ry={r * 0.8} fill={color} />
    <ellipse
      cx={r * -0.3}
      cy={r * -0.3}
      rx={r * 0.5}
      ry={r * 0.22}
      fill="#fff"
      opacity=".35"
    />
  </g>
);

/** Stones in their places. The ones that just got here fall in, a few at a time. */
const Stones = ({
  stones,
  fresh,
}: {
  stones: Placed[];
  fresh: ReadonlySet<string>;
}) =>
  stones.map(({ id, ...stone }, at) => (
    <g
      key={id}
      className={fresh.has(id) ? 'is-falling' : undefined}
      style={{ animationDelay: `${(at % 12) * 35}ms` }}
    >
      <Stone {...stone} />
    </g>
  ));

/** One stone, the size of a severity, to go beside its name. */
export const Pebble = ({ said }: { said: Severity }) => (
  <svg className="pebble" viewBox="0 0 30 22" aria-hidden="true">
    <Stone x={15} y={11} r={SIZES[said]} color={grayOf(0)} turn={0} />
  </svg>
);

/** A severity with its stone. */
export const Said = ({ said }: { said: Severity }) => (
  <span className="said">
    <Pebble said={said} />
    {said}
  </span>
);

/** Every alert, as it came in. */
export function Heap({ alerts }: { alerts: Alert[] }) {
  const stones = useMemo(() => heapUp(alerts), [alerts]);
  const counts = SEVERITIES.map(
    said =>
      `${alerts.filter(alert => alert.said === said).length} ${said.toLowerCase()}`
  );
  return (
    <svg
      className="drawing"
      viewBox="0 0 520 126"
      role="img"
      aria-label={`${alerts.length} alerts in a heap: ${counts.join(', ')}`}
    >
      {stones.map(({ id, ...stone }) => (
        <Stone key={id} {...stone} />
      ))}
    </svg>
  );
}

/** How wide the holes are, sieve by sieve. Any after the last take the finest. */
const HOLES = [30, 22, 16, 11];
const TOP = 50;

/** The stones on their way down, which stand for what went through. */
function dropsOf(through: number, at: number): Placed[] {
  const next = rng(at * 7 + 3);
  const count = Math.min(14, Math.round(through / 6) + 2);
  return Array.from({ length: through ? count : 0 }, (_, one) => ({
    id: String(one),
    x: 110 + ((one + 0.5) / count) * 300 + next() * 20 - 10,
    y: 118 + next() * 34,
    r: 4 + next() * 3.5,
    color: grayOf(one),
    turn: 0,
  }));
}

/** A sieve and the stones it caught, or the gap it leaves when it's lifted out. */
export function SieveDrawing({
  caught,
  through,
  at,
  isIn = true,
}: {
  caught: Alert[];
  through: number;
  /** Its place in the order, from 0. */
  at: number;
  isIn?: boolean;
}) {
  const meshId = useId();
  const stones = useMemo(
    () => layIn(caught, { x: 260, y: TOP, rx: 232, ry: 36 }, at + 11),
    [caught, at]
  );
  const fresh = useArrivals(caught);
  const drops = useMemo(() => dropsOf(through, at), [through, at]);
  const hole = HOLES[at] ?? HOLES.at(-1)!;
  const hoop = (down: number) =>
    `M10 ${TOP + down}A250 46 0 0 0 510 ${TOP + down}`;
  return (
    <svg
      className="drawing"
      viewBox="0 0 520 158"
      role="img"
      aria-label={
        isIn
          ? `A sieve: ${caught.length} caught, ${through} went through`
          : `A gap where the sieve was: all ${through} went through`
      }
    >
      <defs>
        <pattern
          id={meshId}
          width={hole}
          height={hole * 0.42}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={`M0 0H${hole}M0 0V${hole}`}
            stroke="var(--siftmere-wire)"
            strokeWidth="1.6"
          />
        </pattern>
      </defs>
      {drops.map(({ id, ...drop }) => (
        <g key={id}>
          <path
            d={`M${drop.x} ${drop.y - 15}v-12`}
            stroke="var(--siftmere-quiet)"
            strokeWidth="1.3"
            strokeLinecap="round"
            opacity=".45"
          />
          <Stone {...drop} y={isIn ? drop.y : drop.y - 60} />
        </g>
      ))}
      {isIn ? (
        <>
          <ellipse
            cx="260"
            cy={TOP}
            rx="250"
            ry="46"
            fill="var(--siftmere-wood-2)"
          />
          <ellipse
            cx="260"
            cy={TOP + 2}
            rx="240"
            ry="39"
            fill="var(--siftmere-mesh)"
          />
          <ellipse
            cx="260"
            cy={TOP + 2}
            rx="240"
            ry="39"
            fill={`url(#${meshId})`}
          />
          <Stones stones={stones} fresh={fresh} />
          <path
            d={`${hoop(0)}V${TOP + 36}A250 46 0 0 1 10 ${TOP + 36}Z`}
            fill="var(--siftmere-wood-1)"
          />
          <g fill="none" stroke="var(--siftmere-wood-2)" strokeWidth="2">
            <path d={hoop(12)} />
            <path d={hoop(26)} />
          </g>
          <path
            d={hoop(36)}
            fill="none"
            stroke="var(--siftmere-wood-3)"
            strokeWidth="3"
          />
          <g fill="var(--siftmere-wood-3)">
            {[
              [90, 52],
              [102, 54],
              [418, 54],
              [430, 52],
            ].map(([x, down]) => (
              <circle key={x} cx={x} cy={TOP + down!} r="2.6" />
            ))}
          </g>
        </>
      ) : (
        <g
          fill="none"
          stroke="var(--siftmere-quiet)"
          strokeWidth="1.8"
          strokeDasharray="6 6"
          opacity=".7"
        >
          <ellipse cx="260" cy={TOP} rx="248" ry="44" />
          <path d={`M12 ${TOP}v34A248 44 0 0 0 508 ${TOP + 34}v-34`} />
        </g>
      )}
    </svg>
  );
}

/** Where the findings sit in the bowl, as many as it has room to name. */
const PLACES = [
  [118, 50],
  [210, 43],
  [304, 43],
  [398, 50],
  [152, 84],
  [246, 90],
  [340, 88],
  [426, 78],
] as const;

/** The bowl in the lake: the findings by name, and whatever else got through round them. */
export function Bowl({ left }: { left: Alert[] }) {
  const named = left.filter(({ finding }) => finding).slice(0, PLACES.length);
  const rest = useMemo(() => {
    const others = left.filter(({ finding }) => !finding);
    return layIn(
      others,
      { x: 260, y: 66, rx: 226, ry: 42 },
      31,
      PLACES.map(([x, y]) => ({ x, y, r: 39 }))
    );
  }, [left]);
  const fresh = useArrivals(left);
  return (
    <svg
      className="drawing bowl"
      viewBox="0 0 520 186"
      role="img"
      aria-label={`A bowl with ${left.length} left: ${named
        .map(({ finding }) => finding)
        .join(', ')}${rest.length ? `, and ${rest.length} more` : ''}`}
    >
      <g fill="none" stroke="var(--siftmere-on-lake-weak)" strokeWidth="2">
        {[0, 1, 2].map(ring => (
          <ellipse
            key={ring}
            cx="260"
            cy={150 + ring * 7}
            rx={220 + ring * 24}
            ry={17 + ring * 6}
            opacity={0.6 - ring * 0.18}
          />
        ))}
      </g>
      <path
        d="M6 66C20 130 110 164 260 164S500 130 514 66Z"
        fill="var(--siftmere-wood-2)"
      />
      <path
        d="M14 84C40 136 130 160 260 160S480 136 506 84"
        fill="none"
        stroke="var(--siftmere-wood-3)"
        strokeWidth="2"
        opacity=".6"
      />
      <ellipse
        cx="260"
        cy="66"
        rx="254"
        ry="56"
        fill="var(--siftmere-wood-1)"
      />
      <ellipse
        cx="260"
        cy="68"
        rx="242"
        ry="48"
        fill="var(--siftmere-wood-3)"
      />
      <ellipse
        cx="260"
        cy="72"
        rx="234"
        ry="43"
        fill="var(--siftmere-wood-2)"
      />
      <Stones stones={rest} fresh={fresh} />
      {named.map(({ id, finding }, at) => {
        const [x, y] = PLACES[at]!;
        return (
          <g key={id}>
            <ellipse cx={x + 1} cy={y + 5} rx="39" ry="19" opacity=".22" />
            <ellipse cx={x} cy={y} rx="39" ry="20" fill="var(--siftmere-few)" />
            <path
              d={`M${x - 25} ${y - 9}q16 -7 34 -6`}
              stroke="#fff"
              strokeWidth="2.6"
              strokeLinecap="round"
              fill="none"
              opacity=".5"
            />
            <text
              x={x}
              y={y + 6}
              textAnchor="middle"
              fontSize="17.5"
              fontWeight="800"
              fill="var(--siftmere-on-few)"
            >
              {finding}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
