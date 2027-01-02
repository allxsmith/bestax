import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import { Icon } from '@allxsmith/bestax-bulma';
import { useColorMode } from '../blocks/color-scheme';
import { TODAY } from '../data/clock';
import {
  DEEP,
  WIDE,
  roomOf,
  type Edge,
  type Floor as FloorData,
  type Room,
} from '../data/floors';
import { ME, personOf } from '../data/people';
import { useStore } from '../data/store';
import { roomNow, seatsOn, type Seat } from '../data/where';
import {
  Box,
  Figure,
  NO_LOOK,
  P,
  Plant,
  RoomFloor,
  Shell,
  VIEW,
  WALL,
  Windows,
  deskThings,
  lightOf,
  roomThings,
  type Thing,
} from './floor-art';

const HIGH = 0.85;

/** The low walls, a square at a time, so what stands in front covers them. */
const wallThings = (floor: FloorData, color: string): Thing[] =>
  floor.walls.flatMap(({ from: [x, y], along, length, doors = [] }) =>
    Array.from({ length }, (_, step) => step)
      .filter(step => !doors.includes(step))
      .map(step => {
        const isX = along === 'x';
        const a = isX ? x + step : x;
        const b = isX ? y : y + step;
        return {
          depth: a + b + 0.1,
          art: (
            <Box
              x={a}
              y={b}
              w={isX ? 1 : 0.18}
              d={isX ? 0.18 : 1}
              h={HIGH}
              c={color}
            />
          ),
        };
      })
  );

/** The drawing itself. It says nothing: the buttons over it do that. */
const FloorArt = memo(function FloorArt({
  floor,
  seats,
  busy,
  pick,
  isDark,
}: {
  floor: FloorData;
  seats: Seat[];
  /** The ids of the rooms in use. */
  busy: string;
  pick?: string;
  isDark: boolean;
}) {
  const t = lightOf(isDark);
  const mine = isDark ? '#a85a92' : '#8d4a7c';
  const things: Thing[] = [
    ...floor.rooms.flatMap(room =>
      roomThings(room, {
        isBusy: busy.split(' ').includes(room.id),
        tableColor: room.id === pick ? mine : undefined,
        isDark,
        t,
      })
    ),
    ...seats.flatMap(({ desk, is, who }) =>
      deskThings({
        x: desk.x,
        y: desk.y,
        color:
          is === 'mine' || desk.id === pick
            ? mine
            : t(is === 'free' ? '#9bd4b2' : '#fbf8f2'),
        isTaken: is !== 'free',
        look: is === 'free' ? undefined : (who?.look ?? NO_LOOK),
        isDark,
        t,
      })
    ),
    ...floor.standing.map(({ who, x, y, z }) => ({
      depth: x + y + (z ? 0.1 : 0),
      art: (
        <Figure
          x={x}
          y={y}
          z={z ?? 0}
          look={personOf(who)!.look}
          isStanding={!z}
          t={t}
        />
      ),
    })),
    ...floor.plants.map(([x, y, size]) => ({
      depth: x + y,
      art: <Plant x={x} y={y} size={size} t={t} />,
    })),
    ...wallThings(floor, t('#fffdf8')),
  ].sort((a, b) => a.depth - b.depth);
  const firstScreen = Math.min(
    WIDE,
    ...floor.rooms
      .filter(({ y, kind }) => y === 0 && kind !== 'desks')
      .map(({ x }) => (x === 0 ? WIDE : x))
  );
  return (
    <svg
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
      className="floor-art"
      aria-hidden="true"
      focusable="false"
    >
      <Shell isDark={isDark} t={t} />
      {floor.rooms.map(room => (
        <RoomFloor
          key={room.id}
          room={room}
          outline={room.id === pick ? 'var(--portal-accent)' : undefined}
          isDark={isDark}
          t={t}
        />
      ))}
      <Windows along={firstScreen} isDark={isDark} t={t} />
      {things.map(({ art }, index) => (
        <g key={index}>{art}</g>
      ))}
    </svg>
  );
});

/** How far in the floor fades where there's more of it, in pixels. */
const FADE = 24;

/** Where a name is tied to the building: on the face of a back wall, or the
    edge of the floor. */
function edgeSpot([edge, at]: [Edge, number]): [number, number] {
  switch (edge) {
    case 'back':
      return P(at + 0.35, 0.1, WALL);
    case 'left':
      return P(0.1, at + 0.35, WALL);
    case 'front':
      return P(at, DEEP + 0.25, -0.4);
    case 'side':
      return P(WIDE + 0.25, at, -0.4);
  }
}

const place = (x: number, y: number): CSSProperties => ({
  left: `${((x - VIEW.x) / VIEW.width) * 100}%`,
  top: `${((y - VIEW.y) / VIEW.height) * 100}%`,
});

/** What a flag says over the one that's picked. */
export interface Flag {
  title: string;
  text: string;
}

interface Target {
  id: string;
  label: string;
  style: CSSProperties;
  className: string;
}

/**
 * One floor, drawn from data, with a button over every desk, room and person.
 * The picked one is marked where it stands, and its flag flies above the
 * back wall, where there's nobody to cover. It's one stop for the Tab key:
 * the arrow keys move between the buttons, and the list beside the floor on
 * the Spaces page has all of them too.
 */
export function Floor({
  floor,
  day = TODAY,
  pick,
  flag,
  hasNames = true,
  isCropped,
  onPick,
}: {
  floor: FloorData;
  day?: string;
  /** The id of a desk, a room or a person. */
  pick?: string;
  flag?: Flag;
  /** The rooms' names around the outside. */
  hasNames?: boolean;
  /** A closer look at the picked spot, with nothing to press. */
  isCropped?: boolean;
  onPick?: (id: string) => void;
}) {
  const { scheme } = useColorMode();
  const state = useStore();
  const seats = useMemo(() => seatsOn(floor, state, day), [floor, state, day]);
  const isToday = day === TODAY;
  const busy = isToday
    ? floor.rooms
        .filter(room => roomNow(room, state.bookings).isBusy)
        .map(({ id }) => id)
        .join(' ')
    : '';
  const spot = spotFor(floor, seats, pick);
  // A person is found at their desk, which the drawing marks.
  const picked = spot?.seat?.desk.id ?? pick;

  const scrollRef = useRef<HTMLDivElement>(null);
  const along = spot ? (spot.x - VIEW.x) / VIEW.width : 0.4;
  // On a phone the floor is wider than the page: it opens at what's picked.
  useEffect(() => {
    const box = scrollRef.current;
    if (box) box.scrollLeft = along * box.scrollWidth - box.clientWidth / 2;
  }, [along, floor]);
  const [cut, setCut] = useState('');
  const [more, setMore] = useState('');
  useEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    const look = () => {
      const edge = box.getBoundingClientRect();
      const end = box.scrollWidth - box.clientWidth;
      const isBefore = end > 1 && box.scrollLeft > 1;
      const isAfter = end > 1 && box.scrollLeft < end - 1;
      const from = edge.left + (isBefore ? FADE : 0);
      const to = edge.right - (isAfter ? FADE : 0);
      setCut(
        [...box.querySelectorAll<HTMLElement>('.floor-tag')]
          .filter(tag => {
            const { left, right } = tag.getBoundingClientRect();
            return left < from || right > to;
          })
          .map(tag => tag.dataset.room)
          .join(' ')
      );
      setMore(
        [isBefore && 'has-before', isAfter && 'has-after']
          .filter(Boolean)
          .join(' ')
      );
    };
    const sizes = new ResizeObserver(look);
    sizes.observe(box);
    box.addEventListener('scroll', look, { passive: true });
    return () => {
      sizes.disconnect();
      box.removeEventListener('scroll', look);
    };
  }, [floor, picked, day]);

  const targets = onPick ? targetsOn(floor, seats, state.bookings) : [];
  const [stop, setStop] = useState('');
  const stopAt = targets.some(({ id }) => id === stop)
    ? stop
    : targets.some(({ id }) => id === picked)
      ? picked
      : targets[0]?.id;
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const from = targets.findIndex(({ id }) => id === stopAt);
    const last = targets.length - 1;
    const to = {
      ArrowRight: from === last ? 0 : from + 1,
      ArrowDown: from === last ? 0 : from + 1,
      ArrowLeft: from === 0 ? last : from - 1,
      ArrowUp: from === 0 ? last : from - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    const next = targets[to]!.id;
    setStop(next);
    event.currentTarget
      .querySelector<HTMLElement>(`[data-spot="${next}"]`)
      ?.focus();
  };

  const roof = spot && roofOver(spot.x);
  // A flag flies higher where a room's name is in its way.
  const isHigh =
    hasNames &&
    spot &&
    floor.rooms.some(({ tag }) => {
      if (tag[0] !== 'back' && tag[0] !== 'left') return false;
      const [x] = edgeSpot(tag);
      const [from, to] = tag[0] === 'back' ? [x, x + 170] : [x - 170, x];
      return spot.x + 90 > from && spot.x - 90 < to;
    });
  // Up close there's only so much room above.
  const flagAt =
    !spot || roof === undefined
      ? 0
      : Math.max(
          roof - (isHigh ? 70 : 22),
          isCropped ? spot.y - 170 : -Infinity
        );

  const flagged = spot && !spot.isRoom && flag && (
    <>
      <span
        className="floor-line"
        aria-hidden="true"
        style={{
          ...place(spot.x, flagAt),
          height: `${((spot.y - flagAt) / VIEW.height) * 100}%`,
        }}
      />
      <span
        className="floor-flag"
        aria-hidden="true"
        style={place(spot.x, flagAt)}
      >
        <b>{flag.title}</b>
        <span>{flag.text}</span>
      </span>
    </>
  );

  const art = (
    <FloorArt
      floor={floor}
      seats={seats}
      busy={busy}
      pick={picked}
      isDark={scheme === 'dark'}
    />
  );
  if (isCropped)
    return (
      <div
        className="floor is-cropped"
        aria-hidden="true"
        style={
          {
            '--x': spot ? (spot.x - VIEW.x) / VIEW.width : 0.5,
            '--y': spot
              ? ((flagAt + spot.y) / 2 - 6 - VIEW.y) / VIEW.height
              : 0.5,
          } as CSSProperties
        }
      >
        <div className="floor-stage">
          {art}
          {spot && <span className="floor-pin" style={place(spot.x, spot.y)} />}
          {flagged}
        </div>
      </div>
    );
  return (
    <>
      <div className={`floor ${more}`} ref={scrollRef}>
        <div
          className="floor-stage"
          role="toolbar"
          aria-label={`${floor.name} floor. Arrow keys move from one to the next`}
          onKeyDown={move}
        >
          {art}
          {targets.map(({ id, label, style, className }) => (
            <button
              key={id}
              type="button"
              data-spot={id}
              className={`floor-spot ${className}`}
              style={style}
              aria-label={label}
              aria-pressed={id === picked}
              tabIndex={id === stopAt ? 0 : -1}
              onFocus={() => setStop(id)}
              onClick={() => onPick?.(id)}
            />
          ))}
          {hasNames &&
            floor.rooms.map(room => (
              <RoomTag
                key={room.id}
                room={room}
                note={
                  room.kind === 'desks'
                    ? `${freeIn(room, seats)} of ${inside(room, seats).length} desks free`
                    : isToday
                      ? roomNow(room, state.bookings).words
                      : ''
                }
                isPicked={room.id === picked}
                isCut={cut.split(' ').includes(room.id)}
              />
            ))}
          {spot && <span className="floor-pin" style={place(spot.x, spot.y)} />}
          {flagged}
        </div>
      </div>
      {more && (
        <p className="floor-hint" aria-hidden="true">
          <Icon name="arrows-left-right" size="small" />
          Slide the floor to see the rest
        </p>
      )}
    </>
  );
}

/** A room's name, hung outside on its edge of the building. */
function RoomTag({
  room,
  note,
  isPicked,
  isCut,
}: {
  room: Room;
  note: string;
  isPicked: boolean;
  /** Half off the edge of a phone, where part of a name is no use. */
  isCut: boolean;
}) {
  const [x, y] = edgeSpot(room.tag);
  return (
    <span
      className={`floor-tag is-${room.tag[0]}${isPicked ? ' is-picked' : ''}${isCut ? ' is-cut' : ''}`}
      aria-hidden="true"
      data-room={room.id}
      style={place(x, y)}
    >
      <b>{room.name}</b>
      {note && <span>{note}</span>}
    </span>
  );
}

const inside = ({ x, y, w, d }: Room, seats: Seat[]) =>
  seats.filter(
    ({ desk }) => desk.x >= x && desk.x < x + w && desk.y >= y && desk.y < y + d
  );
const freeIn = (room: Room, seats: Seat[]) =>
  inside(room, seats).filter(({ is }) => is === 'free').length;

/** The roofline of the back walls, over a spot. */
function roofOver(x: number) {
  const [corner, top] = P(-0.25, -0.25, WALL);
  return top + Math.abs(x - corner) * 0.5774;
}

/** Where a picked desk, room or person is on the picture, at head height. */
function spotFor(
  floor: FloorData,
  seats: Seat[],
  pick?: string
): { x: number; y: number; seat?: Seat; isRoom: boolean } | undefined {
  if (!pick) return undefined;
  const seat = seats.find(
    ({ desk, who }) => desk.id === pick || who?.id === pick
  );
  if (seat) {
    const isFree = seat.is === 'free';
    const [x, y] = P(
      seat.desk.x + 0.95,
      seat.desk.y + (isFree ? 0.45 : 1.5),
      isFree ? 0.75 : 1.85
    );
    return { x, y, seat, isRoom: false };
  }
  const standing = floor.standing.find(({ who }) => who === pick);
  if (standing) {
    const [x, y] = P(standing.x, standing.y, standing.z ? 1.95 : 2.05);
    return { x, y, isRoom: false };
  }
  const room = roomOf(pick);
  if (room && floor.rooms.includes(room)) {
    const [x, y] = P(room.x + room.w / 2, room.y + room.d / 2, 0.75);
    return { x, y, isRoom: true };
  }
  return undefined;
}

const seatLabel = ({ desk, is, who }: Seat) => {
  if (is === 'free') return `Desk ${desk.name}, free`;
  if (is === 'hidden') return `Desk ${desk.name}, taken. Name not shown`;
  return is === 'mine' || who?.id === ME
    ? `Desk ${desk.name}, yours`
    : `${who!.name}, desk ${desk.name}`;
};

/** A button for everything you can pick, from the back of the floor. */
function targetsOn(
  floor: FloorData,
  seats: Seat[],
  bookings: Parameters<typeof roomNow>[1]
): Target[] {
  return [
    ...floor.rooms
      .filter(({ kind }) => kind !== 'desks')
      .map(room => {
        const [x, y] = P(room.x + room.w / 2, room.y + room.d / 2, 0.4);
        const { long } = roomNow(room, bookings);
        return {
          id: room.id,
          label: [room.name, long].filter(Boolean).join('. '),
          style: place(x, y),
          className: 'is-room',
        };
      }),
    ...seats.map(seat => {
      const [x, y] = P(seat.desk.x + 0.95, seat.desk.y + 0.95, 0.8);
      return {
        id: seat.desk.id,
        label: seatLabel(seat),
        style: place(x, y),
        className: 'is-desk',
      };
    }),
    ...floor.standing.map(({ who, x, y, z = 0 }) => {
      const person = personOf(who)!;
      const [a, b] = P(x, y, z + 0.8);
      return {
        id: who,
        label: `${person.name}, ${person.job}`,
        style: place(a, b),
        className: 'is-person',
      };
    }),
  ];
}
