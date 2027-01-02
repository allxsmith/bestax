import { useMemo, type CSSProperties } from 'react';
import { Button } from '@allxsmith/bestax-bulma';
import { rng, s } from '../blocks/skelderby-world';
import { useIsPhone } from '../composites/hooks.ts';
import { useGapmarsh } from '../gapmarsh.tsx';
import type { Place, Point, Way } from '../inventory.ts';
import { cutBy, endOf, walk } from '../walk.ts';
import { blob, Flag, Gate, Heron, Tuft } from './shapes.tsx';
import { bendOf, spotsFor, TALL, WIDE, type Spot } from './spots.ts';

/** A way's curve, and the middle of it. Ways from outside start at the shore. */
function curve(way: Way, spots: Map<string, Spot>, isTall: boolean) {
  const [endX, endY] = spots.get(way.to)!;
  const isFromShore = way.from === 'outside';
  const [x, y] = !isFromShore
    ? spots.get(way.from)!
    : isTall
      ? [endX * 0.72 + 50, 58]
      : [112, endY * 0.62 + 130];
  const acrossX = endX - x;
  const acrossY = endY - y;
  const length = Math.hypot(acrossX, acrossY) || 1;
  const bend = bendOf(way, isTall);
  const overX = (x + endX) / 2 - (acrossY / length) * bend;
  const overY = (y + endY) / 2 + (acrossX / length) * bend;
  const middle: Spot = [
    x / 4 + overX / 2 + endX / 4,
    y / 4 + overY / 2 + endY / 4,
  ];
  const gate: Spot = !isFromShore
    ? middle
    : isTall
      ? [middle[0], 112]
      : [Math.min(middle[0], 166), middle[1]];
  return { d: `M${x} ${y}Q${overX} ${overY} ${endX} ${endY}`, middle, gate };
}

/** A name on one line, or on two where the islands are narrow. */
function lines(name: string, isTwo: boolean) {
  const words = name.split(' ');
  if (!isTwo || words.length < 2) return [name];
  const last = words.pop()!;
  return [words.join(' '), last];
}

/** The water's ripples, and sedge where it covers nothing. */
function growth(isTall: boolean, spots: Spot[], middles: Spot[]) {
  const { width, height } = isTall ? TALL : WIDE;
  const next = rng(91);
  const ripples = Array.from(
    { length: isTall ? 46 : 110 },
    () => [next() * width, next() * height, 8 + next() * 16] as const
  );
  const tufts = Array.from(
    { length: isTall ? 16 : 46 },
    () => [next() * width, next() * height, 0.7 + next() * 0.5] as const
  ).filter(([x, y]) => {
    if (isTall ? y < 82 : x < 185) return false;
    const reach = isTall ? [48, 62, 50] : [98, 76, 72];
    return (
      !spots.some(
        ([atX, atY]) =>
          Math.abs(atX - x) < reach[0]! &&
          y > atY - reach[1]! &&
          y < atY + reach[2]!
      ) && !middles.some(([atX, atY]) => Math.hypot(atX - x, atY - y) < 38)
    );
  });
  return { ripples, tufts };
}

interface FenProps {
  closed: Point[];
  /** With it, each gate is a button. */
  onPress?: (point: Point) => void;
  /** The place to ring. */
  at?: Place;
  /** Draws it to be read at half its size: names on two lines, and no counts. */
  isSmall?: boolean;
}

/**
 * The fen: outside on the shore, data on the islands at the far side, and a
 * boardwalk for each way. A phone gets it drawn from top to bottom.
 */
export function Fen({ closed, onPress, at, isSmall = false }: FenProps) {
  const isTall = useIsPhone();
  const { places, ways, points } = useGapmarsh();
  const { width, height } = isTall ? TALL : WIDE;
  const { routes, reached, carries } = useMemo(
    () => walk({ places, ways }, closed),
    [places, ways, closed]
  );
  const { spots, curves, ripples, tufts } = useMemo(() => {
    const spots = spotsFor(places, isTall);
    const curves = new Map(ways.map(way => [way, curve(way, spots, isTall)]));
    return {
      spots,
      curves,
      ...growth(
        isTall,
        places
          .filter(({ kind }) => kind !== 'outside')
          .map(({ id }) => spots.get(id)!),
        [...curves.values()].flatMap(({ middle, gate }) => [middle, gate])
      ),
    };
  }, [places, ways, isTall]);

  const islands = places.filter(({ kind }) => kind !== 'outside');
  const isTwo = isTall || isSmall;
  const nameSize = isTall ? 12.5 : isSmall ? 25 : 17;
  const told = places
    .filter(({ kind }) => kind === 'data')
    .map(
      ({ id, name }) =>
        `${name} ${reached.has(id) ? 'can be reached' : 'can’t be reached'}`
    )
    .join(', ');

  return (
    <div
      className="fen"
      style={{ aspectRatio: `${width} / ${height}` } as CSSProperties}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`A map of ${islands.length} places, with ${routes.length} ${s(routes.length, 'way')} in from outside. ${told}.`}
      >
        <rect width={width} height={height} fill="var(--gapmarsh-water)" />
        {ripples.map(([x, y, length], index) => (
          <path
            key={index}
            d={`M${x} ${y}q${length / 4}-3 ${length / 2} 0t${length / 2} 0`}
            className="fen-ripple"
          />
        ))}
        {tufts.map(([x, y, size], index) => (
          <Tuft key={index} x={x} y={y} size={isTall ? size * 0.7 : size} />
        ))}
        <path
          className="fen-shore"
          d={
            isTall
              ? `M0 0H${width}V52Q${width * 0.85} 70 ${width * 0.7} 58T${width * 0.35} 62T0 54Z`
              : `M0 0H92Q122 70 104 150T116 320T102 490T118 620T96 ${height}H0Z`
          }
        />
        {ways.map(way => {
          const { d } = curves.get(way)!;
          const load = carries.get(way);
          const state =
            load === undefined ? 'is-under' : load ? 'is-used' : 'is-idle';
          return (
            <g key={`${way.from}>${way.to}`} className={`way ${state}`}>
              <path
                className="way-sunk"
                d={d}
                strokeWidth={isTall ? 4 : 7}
                strokeDasharray={isTall ? '3 9' : '5 16'}
              />
              <g className="way-planks">
                <path
                  d={d}
                  strokeWidth={isTall ? 5 + (load ?? 0) / 2 : 8 + (load ?? 0)}
                  strokeDasharray={isTall ? '3 2' : '5 3'}
                />
                <path d={d} strokeWidth={isTall ? 1.2 : 2} />
              </g>
            </g>
          );
        })}
        {islands.map((place, index) => {
          const [x, y] = spots.get(place.id)!;
          const isData = place.kind === 'data';
          const isHub = place.id === 'staff';
          const halfWidth = isTall ? (isHub ? 46 : 36) : isHub ? 86 : 73;
          const halfHeight = isTall ? (isHub ? 32 : 27) : isHub ? 52 : 42;
          const name = lines(place.name, isTwo);
          const waysIn = routes.filter(
            route => endOf(route) === place.id
          ).length;
          const markX = x + halfWidth * 0.3;
          const markY = y - halfHeight * (isTwo ? 0.55 : 0.42);
          return (
            <g key={place.id}>
              <path
                className="fen-ring"
                d={blob(x, y + 2, halfWidth + 7, halfHeight + 7, 300 + index)}
              />
              <path
                className={place.id === at?.id ? 'fen-land is-at' : 'fen-land'}
                d={blob(x, y, halfWidth, halfHeight, 300 + index)}
              />
              {!isData ? (
                <Tuft
                  x={x + halfWidth * 0.45}
                  y={y - halfHeight * (isTwo ? 0.72 : 0.58)}
                  size={isTall ? 0.6 : 0.9}
                />
              ) : reached.has(place.id) ? (
                <Flag x={markX} y={markY} />
              ) : (
                <Heron x={markX} y={markY} />
              )}
              <text
                x={x}
                y={y + (name.length > 1 ? nameSize * 0.05 : nameSize * 0.35)}
                fontSize={nameSize}
                fontWeight="800"
              >
                {name.map((line, row) => (
                  <tspan key={row} x={x} dy={row ? nameSize : 0}>
                    {line}
                  </tspan>
                ))}
              </text>
              {isData && !isTwo && (
                <text x={x} y={y + 25} fontSize="15" fontWeight="500">
                  {waysIn ? `${waysIn} ${s(waysIn, 'way')} in` : 'no way in'}
                </text>
              )}
            </g>
          );
        })}
        {isTall ? (
          <text x={width / 2} y="30" fontSize="15" fontWeight="800">
            Anyone outside
          </text>
        ) : (
          <text
            transform={`translate(${isSmall ? 58 : 56} ${height / 2}) rotate(-90)`}
            fontSize={isSmall ? 27 : 20}
            fontWeight="800"
          >
            Anyone outside
          </text>
        )}
      </svg>
      {points.map(point => {
        // A gate that cuts more than one way stands on the first of them.
        const way = ways.find(({ from, to }) =>
          point.cuts.some(cut => cut.from === from && cut.to === to)
        );
        if (!way) return null;
        const [x, y] = curves.get(way)!.gate;
        const isClosed = closed.includes(point);
        // From the left even in a right-to-left page: the drawing doesn't mirror.
        const style = {
          left: `${(x / width) * 100}%`,
          top: `${(y / height) * 100}%`,
        };
        if (!onPress)
          return (
            <span
              key={point.id}
              className={isTall ? 'fen-gate is-tall' : 'fen-gate'}
              style={style}
            >
              <Gate isClosed={isClosed} />
            </span>
          );
        const cut = cutBy({ places, ways }, point, closed);
        return (
          <Button
            key={point.id}
            className="fen-gate"
            style={style}
            data-gate={point.id}
            aria-pressed={isClosed}
            aria-label={`${point.name}, ${cut} ${s(cut, 'way')} in`}
            onClick={() => onPress(point)}
          >
            <Gate isClosed={isClosed} />
          </Button>
        );
      })}
    </div>
  );
}
