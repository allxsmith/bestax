import { listed } from '../format.ts';
import type { Opening, Plan, Room } from '../projects.ts';

const path = ({ x, y, long, isDown }: Opening) =>
  `M${x} ${y}${isDown ? 'v' : 'h'}${long}`;
const noteOf = ({ note, w, d }: Room) => note ?? `${w} by ${d}`;

/** The most a plan is given of the page, in pixels. */
const WIDEST = 616;
const TALLEST = 440;

/** The rooms from above, drawn from their sizes, with the front at the bottom. */
export function PlanDrawing({ plan, name }: { plan: Plan; name: string }) {
  const { rooms, doors, windows, way, people, of } = plan;
  const wide = Math.max(...rooms.map(({ x, w }) => x + w));
  const deep = Math.max(...rooms.map(({ y, d }) => y + d));
  const edge = Math.max(wide * 0.11, deep * 0.14);
  const whole = { wide: wide + edge * 2, deep: deep + edge * 2 };
  // The words are in feet too, so a small plan drawn large has smaller ones.
  const px = Math.min(WIDEST / whole.wide, TALLEST / whole.deep);
  const text = 19 / px;
  const pad = 9 / px;
  const top = -edge * 0.5;
  const says = rooms
    .map(room => [room.name, noteOf(room)].filter(Boolean).join(', '))
    .join('; ');
  return (
    <svg
      viewBox={`${-edge} ${-edge} ${whole.wide} ${whole.deep}`}
      className="plan"
      style={{ maxWidth: Math.round(whole.wide * px) }}
      role="img"
      aria-label={`${of ?? name} from above, ${listed(rooms.length, 'room or space', 'rooms and spaces')}: ${says}.`}
    >
      {rooms.map(room => (
        <g key={room.name}>
          <rect
            x={room.x}
            y={room.y}
            width={room.w}
            height={room.d}
            className={`room is-${room.is ?? 'inside'}`}
          />
          <text
            x={room.x + pad}
            y={room.y + pad + text * 0.9}
            fontSize={text * 1.08}
            className="room-name"
          >
            {room.name}
          </text>
          <text
            x={room.x + pad}
            y={room.y + pad + text * 2.2}
            fontSize={text * 0.94}
            className="room-note"
          >
            {noteOf(room)}
          </text>
        </g>
      ))}
      <path className="doors" d={doors.map(path).join('')} />
      <path className="panes" d={windows.map(path).join('')} />
      <path
        className="line is-thin"
        d={`M0 ${top}H${wide}M0 ${top - pad / 2}v${pad}M${wide} ${top - pad / 2}v${pad}`}
      />
      <text
        x={wide / 2}
        y={top - text * 0.35}
        fontSize={text}
        textAnchor="middle"
      >
        {wide} ft
      </text>
      <path
        className="line"
        d={`M${way} ${deep + edge * 0.9}V${deep + edge * 0.25}m${-pad} ${pad}l${pad} ${-pad} ${pad} ${pad}`}
      />
      <text
        x={way + pad * 1.6}
        y={deep + edge * 0.9}
        fontSize={text}
        textAnchor="start"
      >
        Come in here
      </text>
      {people.map(([x, y]) => (
        <circle key={`${x} ${y}`} cx={x} cy={y} r={5.5 / px} className="dot" />
      ))}
    </svg>
  );
}
