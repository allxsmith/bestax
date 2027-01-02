import { useId } from 'react';
import { useIsPhone } from '../composites/hooks.ts';
import { useLatchround } from '../latchround.tsx';
import { canRead, lastLook, pageOf } from '../reach.ts';
import { inARow } from './tags.ts';
import { layOut, type Door } from './spots.ts';

/** How big things are drawn, across a page and down a phone. */
const WIDE = {
  wall: 6,
  edge: 9.6,
  name: 23,
  nameY: 33,
  inset: 16,
  tile: 34,
  gap: 8,
  top: 46,
  door: 19,
  lock: 1,
  tag: { width: 64, height: 27, size: 18, up: 11, over: 32 },
  hatch: 10,
};
const TALL = {
  wall: 3,
  edge: 10.5,
  name: 14,
  nameY: 20,
  inset: 9,
  tile: 15,
  gap: 4,
  top: 27,
  door: 11,
  lock: 0.62,
  tag: { width: 38, height: 17, size: 12.5, up: 6, over: 18 },
  hatch: 6,
};
type Scale = typeof WIDE;

/** An open door with footprints through it, or a locked one. */
function DoorSign({
  door: { from, x, y, isFlat },
  isOpen,
  scale,
}: {
  door: Door;
  isOpen: boolean;
  scale: Scale;
}) {
  const half = scale.door;
  const turn = isFlat ? '' : ' rotate(90)';
  return (
    <g className="door" transform={`translate(${x} ${y})${turn}`}>
      {isOpen ? (
        <>
          <path
            d={`M${-half} 0H${half}`}
            stroke="var(--latchround-lit)"
            strokeWidth={scale.wall + 2}
          />
          <path
            className="door-swing"
            d={`M${-half} 0V${-half * 1.7}A${half * 1.9} ${half * 1.9} 0 0 1 ${half} 0`}
            strokeWidth={scale.wall * 0.3}
          />
          {(from ? [-2, -1, 1, 2] : [-2, -1]).map(step => (
            <circle
              key={step}
              cx={half / 4}
              cy={(step * half) / 2}
              r={half / 8}
              fill="var(--latchround-tile)"
            />
          ))}
        </>
      ) : (
        <>
          <path
            d={`M${-half} 0H${half}`}
            stroke="var(--latchround-rust)"
            strokeWidth={scale.wall + 4}
          />
          <g
            transform={isFlat ? undefined : 'rotate(-90)'}
            fill="var(--latchround-on-rust)"
          >
            <circle r={half * 0.8} fill="var(--latchround-rust)" />
            <g transform={`scale(${scale.lock})`}>
              <rect x="-6.5" y="-1.5" width="13" height="9" rx="1" />
              <path
                d="M-4-1.5V-4.5A4 4 0 0 1 4-4.5V-1.5"
                stroke="var(--latchround-on-rust)"
                strokeWidth="2"
                fill="none"
              />
            </g>
          </g>
        </>
      )}
    </g>
  );
}

/**
 * The site as a floor plan. A room a scan with these keys walks into is lit,
 * and each tile on its floor is a page. A phone has a plan of its own.
 */
export function Plan({ had, at }: { had: string[]; at?: string }) {
  const isTall = useIsPhone();
  const drawingId = useId();
  const { rooms, findings, scans } = useLatchround();
  const scale = isTall ? TALL : WIDE;
  const { width, height, boxes, doors } = layOut(rooms, isTall);
  const { wall, tile, gap, tag } = scale;
  const litIds = new Set(
    rooms
      .filter(({ pages }) => pages.some(page => canRead(page, had)))
      .map(({ id }) => id)
  );
  /** A room's findings, without one the last scan to get there didn't see. */
  const tagsIn = (id: string, space: { from: number; to: number }) =>
    inARow(
      findings
        .filter(finding => finding.room === id)
        .filter(finding => {
          const look = lastLook(rooms, finding, scans);
          return !look || look.saw.includes(finding.id);
        })
        .map(finding => {
          const page = pageOf(rooms, finding);
          const isSeen = !!page && canRead(page, had);
          return { text: isSeen ? finding.id : `${finding.id}?`, isSeen };
        }),
      { ...space, gap, least: tag.width, letter: tag.size * 0.42 }
    );
  const isOpen = ({ from, to }: Door) =>
    litIds.has(to) && (from === undefined || litIds.has(from));
  const told = rooms
    .map(({ name, pages }) => {
      const read = pages.filter(page => canRead(page, had)).length;
      return `${name}: ${read} of ${pages.length} pages reached`;
    })
    .join('. ');

  return (
    <svg
      className="plan"
      viewBox={`${-scale.edge} ${-wall} ${width + scale.edge + wall} ${height + wall * 2}`}
      role="img"
      aria-label={`A floor plan of the site. ${told}.`}
    >
      <defs>
        <pattern
          id={`${drawingId}hatch`}
          width={scale.hatch}
          height={scale.hatch}
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect
            width={scale.hatch}
            height={scale.hatch}
            fill="var(--latchround-dark)"
          />
          <path
            d={`M0 0V${scale.hatch}`}
            stroke="var(--latchround-hatch)"
            strokeWidth={scale.hatch * 0.22}
          />
        </pattern>
        <radialGradient id={`${drawingId}lit`} cy=".4" r=".8">
          <stop stopColor="var(--latchround-glow)" />
          <stop offset="1" stopColor="var(--latchround-lit)" />
        </radialGradient>
      </defs>
      {rooms.map(({ id, name, pages }) => {
        const [x, y, wide, high] = boxes.get(id)!;
        const isLit = litIds.has(id);
        const isEntered = doors.some(
          ({ to, isFlat, x: doorX }) => to === id && !isFlat && doorX === x
        );
        // The way in from the street takes the corner of a low room.
        const left =
          x +
          scale.inset +
          (isEntered && high < tile * 3.7 ? tag.over * 1.5 : 0);
        const across = Math.max(
          1,
          Math.floor((wide - scale.inset * 2 + gap) / (tile + gap))
        );
        return (
          <g key={id} className={isLit ? 'room is-lit' : 'room'}>
            <rect
              className="room-floor"
              x={x}
              y={y}
              width={wide}
              height={high}
              fill={`url(#${drawingId}${isLit ? 'lit' : 'hatch'})`}
              strokeWidth={wall}
            />
            <text
              x={left}
              y={y + scale.nameY}
              fontSize={scale.name}
              strokeWidth={scale.name / 3}
            >
              {name}
            </text>
            {pages.map((page, index) => {
              const isRead = canRead(page, had);
              const edge = isRead ? 0 : wall / 6;
              return (
                <rect
                  key={page.address}
                  className={isRead ? 'page-tile is-read' : 'page-tile'}
                  x={left + (index % across) * (tile + gap) + edge}
                  y={
                    y +
                    scale.top +
                    Math.floor(index / across) * (tile + gap) +
                    edge
                  }
                  width={tile - edge * 2}
                  height={tile - edge * 2}
                  strokeWidth={wall / 3}
                  strokeDasharray={isTall ? '2.5 2' : '5 3.5'}
                />
              );
            })}
            {tagsIn(id, {
              from: scale.inset + (isEntered ? tag.over : 0),
              to: wide - scale.inset,
            }).map(({ text, isSeen, left: tagLeft, width: tagWidth }) => {
              const tagY = y + high - tag.height - tag.up;
              return (
                <g
                  key={text}
                  className={isSeen ? 'tag-old is-seen' : 'tag-old'}
                >
                  <rect
                    x={x + tagLeft}
                    y={tagY}
                    width={tagWidth}
                    height={tag.height}
                    strokeWidth={wall / 3}
                    strokeDasharray={isSeen ? undefined : '4 3'}
                  />
                  <text
                    x={x + tagLeft + tagWidth / 2}
                    y={tagY + tag.height * 0.72}
                    fontSize={tag.size}
                  >
                    {text}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
      {at && boxes.has(at) && (
        <rect
          className="room-ring"
          x={boxes.get(at)![0]}
          y={boxes.get(at)![1]}
          width={boxes.get(at)![2]}
          height={boxes.get(at)![3]}
          strokeWidth={wall * 1.6}
        />
      )}
      {doors
        .filter(({ from }) => from === undefined || litIds.has(from))
        .map(door => (
          <DoorSign
            key={`${door.from}>${door.to}`}
            door={door}
            isOpen={isOpen(door)}
            scale={scale}
          />
        ))}
    </svg>
  );
}
