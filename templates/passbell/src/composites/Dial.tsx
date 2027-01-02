// The lunch dial. One turn of it is the next half hour, with now at the top: a
// ring is somewhere to cook, a bar is something to make, as long as it takes,
// and a line across is when one order is ready, where all its bars stop.
import { useId, type ReactNode } from 'react';
import {
  clock,
  countName,
  dialText,
  isLate,
  itemOf,
  shortName,
  STATIONS,
  stationOf,
  type Job,
  type Order,
  type StationId,
} from '../lunch';

/** Degrees to a minute. */
const DEGREES = 12;
/** What it shows: two minutes ago to twenty-five from now. */
const FIRST = -24;
const LAST = 300;
const CENTER = { x: 462, y: 406 };
const RIM = 344;
/** The outermost ring's middle, and how wide each ring and its gap are. */
const TOP = 314;
const RING = 32;
const GAP = 4;
const HUB = 80;
const BOX = { width: 108, height: 50 };
const SMALL_BOX = { width: 100, height: 48 };

const at = (radius: number, angle: number) => {
  const turn = ((angle - 90) * Math.PI) / 180;
  return {
    x: CENTER.x + radius * Math.cos(turn),
    y: CENTER.y + radius * Math.sin(turn),
  };
};
const point = ({ x, y }: { x: number; y: number }) =>
  `${x.toFixed(2)} ${y.toFixed(2)}`;
const arc = (radius: number, from: number, to: number) =>
  `M${point(at(radius, from))}A${radius} ${radius} 0 ${Math.abs(to - from) > 180 ? 1 : 0} ${to > from ? 1 : 0} ${point(at(radius, to))}`;
const across = (from: number, to: number, angle: number) =>
  `M${point(at(from, angle))}L${point(at(to, angle))}`;

const FIRST_RINGS = new Map<StationId, number>();
let rings = 0;
for (const { id, spots } of STATIONS) {
  FIRST_RINGS.set(id, rings);
  rings += spots;
}
const RINGS = rings;
const ringOf = (station: StationId, spot: number) =>
  TOP - (FIRST_RINGS.get(station)! + spot) * (RING + GAP);

interface Tag {
  order: Order;
  /** Where its line is, and where its tag is, which others may have moved. */
  line: number;
  angle: number;
  x: number;
  y: number;
}

/** Each order's tag outside the rim, moved round until none covers another. */
function tagsOf(
  orders: readonly Order[],
  now: number,
  box: { width: number; height: number }
): Tag[] {
  const place = (angle: number) => {
    const { x, y } = at(1, angle);
    const reach =
      RIM +
      7 +
      (Math.abs(x - CENTER.x) * box.width +
        Math.abs(y - CENTER.y) * box.height) /
        2;
    return at(reach, angle);
  };
  const placed: Tag[] = [];
  const put = (order: Order, line: number, step: number) => {
    let angle = line;
    let spot = place(angle);
    const isClear = () =>
      placed.every(
        each =>
          Math.abs(each.x - spot.x) >= box.width + 6 ||
          Math.abs(each.y - spot.y) >= box.height + 6
      );
    while (!isClear() && Math.abs(angle - line) < 180) {
      angle += step;
      spot = place(angle);
    }
    placed.push({ order, line, angle, ...spot });
  };
  const shown = orders
    .filter(order => order.servedAt === undefined)
    .sort((one, other) => one.due - other.due || one.no - other.no);
  // The late ones first, back from the hand, and then the rest on from it.
  shown
    .filter(order => isLate(order, now))
    .sort((one, other) => other.told - one.told)
    .forEach(order =>
      put(order, Math.max(FIRST, (order.told - now) * DEGREES), -2)
    );
  shown
    .filter(order => !isLate(order, now))
    .forEach(order => {
      const line = (order.due - now) * DEGREES;
      if (line <= LAST) put(order, line, 2);
    });
  return placed;
}

/** Whoever is too far off for the dial. */
export const beyondDial = (orders: readonly Order[], now: number) =>
  orders.filter(
    ({ servedAt, due }) =>
      servedAt === undefined && (due - now) * DEGREES > LAST
  );

export function Dial({
  orders,
  now,
  picked,
  look = 'full',
  label,
}: {
  orders: readonly Order[];
  now: number;
  /** The one order to bring forward, by its number. */
  picked?: number;
  /** `small` has room for short names only, and `bare` for none. */
  look?: 'full' | 'small' | 'bare';
  label?: string;
}) {
  const id = useId();
  const isBare = look === 'bare';
  const isSmall = look === 'small';
  const box = isSmall ? SMALL_BOX : BOX;
  const tags = tagsOf(orders, now, box);
  const faint = (no: number) =>
    picked !== undefined && picked !== no ? 'is-faint' : '';
  const bars = orders.flatMap(order =>
    order.servedAt === undefined
      ? order.jobs.filter(({ isDone }) => !isDone).map(job => ({ order, job }))
      : []
  );
  return (
    <svg
      className="dial"
      viewBox={isBare ? '108 46 708 714' : '0 0 924 812'}
      role="img"
      aria-label={label ?? dialText(orders, now)}
    >
      <circle className="dial-face" cx={CENTER.x} cy={CENTER.y} r={338} />
      {Array.from({ length: RINGS }, (_, ring) => (
        <path
          key={ring}
          className="dial-ring"
          d={arc(TOP - ring * (RING + GAP), FIRST, LAST)}
        />
      ))}
      {!isBare &&
        Array.from({ length: LAST / DEGREES + 1 }, (_, minute) => (
          <path
            key={minute}
            className="dial-tick"
            d={across(
              334,
              (now + minute) % 5 === 0 ? 345 : 340,
              minute * DEGREES
            )}
          />
        ))}
      {tags.map(({ order, line }) => (
        <path
          key={order.no}
          className={`dial-line ${isLate(order, now) ? 'is-late' : ''} ${picked === order.no ? 'is-picked' : faint(order.no)}`}
          d={across(HUB + 6, 338, line)}
        />
      ))}
      {bars.map(({ order, job }) => (
        <Bar
          key={`${order.no} ${job.item}`}
          id={`${id}-${order.no}-${job.item}`}
          job={job}
          now={now}
          isLate={isLate(order, now)}
          isPicked={picked === order.no}
          className={faint(order.no)}
          hasText={look === 'full'}
        />
      ))}
      {!isBare &&
        STATIONS.filter(
          ({ id: station }) => !isSmall || station !== 'drinks'
        ).map(({ id: station, name, spots }) => (
          <Curved
            key={station}
            id={`${id}-${station}`}
            d={arc(
              ringOf(station, 0) - ((spots - 1) * (RING + GAP)) / 2 - 6,
              288,
              334.5
            )}
            className={isSmall ? 'dial-station is-small' : 'dial-station'}
            offset="100%"
            anchor="end"
          >
            {name}
          </Curved>
        ))}
      <path className="dial-hand" d={across(HUB - 4, 352, 0)} />
      <circle className="dial-hub" cx={CENTER.x} cy={CENTER.y} r={HUB} />
      <text
        className="dial-time"
        x={CENTER.x}
        y={CENTER.y + (isBare ? 11 : 2)}
        textAnchor="middle"
      >
        {clock(now)}
      </text>
      {!isBare && (
        <text
          className={isSmall ? 'dial-now is-small' : 'dial-now'}
          x={CENTER.x}
          y={CENTER.y + 31}
          textAnchor="middle"
        >
          now
        </text>
      )}
      {!isBare &&
        tags.map(({ order, line, angle, x, y }) => {
          const late = isLate(order, now);
          const isDark = late || picked === order.no;
          const name = shortName(order.name);
          return (
            <g
              key={order.no}
              className={`dial-tag ${isDark ? 'is-dark' : ''} ${faint(order.no)}`}
            >
              {angle !== line && (
                <path
                  className="dial-lead"
                  d={`M${point(at(RIM, line))}L${point({ x, y })}`}
                />
              )}
              <rect
                x={x - box.width / 2}
                y={y - box.height / 2}
                width={box.width}
                height={box.height}
                rx={14}
              />
              <text
                className={isSmall ? 'dial-name is-small' : 'dial-name'}
                x={x}
                y={isSmall ? y + 11 : y - 3}
                textAnchor="middle"
              >
                {isSmall
                  ? name.replace(/^Table /, 'T').slice(0, 5)
                  : name.length > 11
                    ? `${name.slice(0, 10)}…`
                    : name}
              </text>
              {!isSmall && (
                <text className="dial-due" x={x} y={y + 17} textAnchor="middle">
                  {late ? `${now - order.told} min late` : clock(order.due)}
                </text>
              )}
            </g>
          );
        })}
    </svg>
  );
}

function Curved({
  id,
  d,
  className,
  offset = '50%',
  anchor = 'middle',
  children,
}: {
  id: string;
  d: string;
  className: string;
  offset?: string;
  anchor?: 'middle' | 'end';
  children: ReactNode;
}) {
  return (
    <>
      <path id={id} d={d} fill="none" />
      <text className={className}>
        <textPath href={`#${id}`} startOffset={offset} textAnchor={anchor}>
          {children}
        </textPath>
      </text>
    </>
  );
}

/** How much of a bar's length a letter takes. */
const LETTER = 10.4;

function Bar({
  id,
  job,
  now,
  isLate: late,
  isPicked,
  className,
  hasText,
}: {
  id: string;
  job: Job;
  now: number;
  isLate: boolean;
  isPicked: boolean;
  className: string;
  hasText: boolean;
}) {
  const { station } = itemOf(job.item);
  const radius = ringOf(station, job.spot);
  const from = Math.max(FIRST, (job.from - now) * DEGREES) + 0.8;
  // What should be done and isn't reaches the hand, and stays on it.
  const to = Math.min(LAST, (Math.max(job.to, now) - now) * DEGREES) - 0.8;
  if (from >= LAST || to <= from) return null;
  // The hand crosses what's cooking, so the words keep to the longer side.
  const isCut = from < 0 && to > 0;
  const start = isCut && to > -from ? 1.5 : from;
  const end = isCut && to <= -from ? -1.5 : to;
  const middle = (start + end) / 2;
  /** At the foot of the dial the words would be upside down. */
  const isFlipped = middle > 95 && middle < 265;
  const length = (radius * (end - start) * Math.PI) / 180;
  const [firstWord] = itemOf(job.item).name.split(' ');
  const whole = countName(job);
  const short = job.count > 1 ? `${job.count} ${firstWord}` : firstWord!;
  const words = [whole, short, String(job.count)].find(
    text => length > text.length * LETTER + (text.length > 1 ? 10 : 6)
  );
  const look = late ? 'is-late' : job.isOn ? 'is-on' : 'is-next';
  const middleLine = radius + (isFlipped ? 6.8 : -6.8);
  return (
    <g className={className}>
      <path className={`dial-bar ${look}`} d={arc(radius, from, to)} />
      {isPicked && (
        <path
          className="dial-edge"
          d={`${arc(radius + 14, from, to)}${arc(radius - 14, from, to)}`}
        />
      )}
      {hasText && words && (
        <Curved
          id={id}
          d={
            isFlipped
              ? arc(middleLine, end, start)
              : arc(middleLine, start, end)
          }
          className={`dial-words ${look}`}
        >
          {words}
        </Curved>
      )}
    </g>
  );
}

/** What the colors mean, and how to read it. */
export function DialKey() {
  return (
    <div className="dial-key">
      <ul>
        {[
          ['is-on', 'Cooking'],
          ['is-next', 'Not on yet'],
          ['is-late', 'Late'],
        ].map(([look, text]) => (
          <li key={look}>
            <span className={`dial-swatch ${look}`} />
            {text}
          </li>
        ))}
      </ul>
      <p>
        The hand is now. Each line across is when one order is ready, all of it
        together.
      </p>
    </div>
  );
}

export const stationName = (job: Job) =>
  stationOf(itemOf(job.item).station).name;
