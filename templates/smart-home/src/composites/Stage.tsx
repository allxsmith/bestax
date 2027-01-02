/**
 * The house with its front wall off. `HousePicture` is the drawing for any
 * house: now, last night's, or what a routine would leave. `Stage` fills a box
 * with it and lays each room's label over the room it names.
 */
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Button, Popover, Span } from '@allxsmith/bestax-bulma';
import {
  CutawayHouse,
  HOUSE_VIEWS,
  ROOM_BOXES,
  type CutawayHouseProps,
  type HouseRoom,
  type HouseView,
} from '../scenes/cutaway-house';
import type { Home, Room } from '../hub';
import { useDegrees } from '../data/settings';
import {
  clock,
  hourOf,
  isOn,
  isOpen,
  levelOf,
  ofType,
  temperatureOf,
  useHome,
} from '../home';
import { LampSlider } from './LampSlider';

/**
 * Where the drawing has a room, by the house's own id. It calls Otto's the
 * kids' room, since it's drawn for any house. One it has no place for stays in
 * the lists and off the picture.
 */
export const sceneRoom = (id: string): HouseRoom | undefined => {
  const room = id === 'otto' ? 'kids' : id;
  return room in ROOM_BOXES ? (room as HouseRoom) : undefined;
};
export const sceneRooms = (ids: readonly string[]) =>
  ids.flatMap(id => sceneRoom(id) ?? []);

const pictureOf = (home: Home): CutawayHouseProps => {
  const hour = hourOf(home.at);
  return {
    hour,
    lamps: Object.fromEntries(
      home.rooms.map(({ id }) => [sceneRoom(id) ?? id, levelOf(home, id) / 100])
    ),
    isGarageOpen: isOpen(home, 'garage'),
    isDoorOpen: isOpen(home, 'door'),
    areBlindsDown: ofType(home, 'blind', 'bedroom').some(blind => blind.down),
    hasCar: isOn(home, 'car'),
    hasParcel: isOn(home, 'parcel'),
    isOvenOn: isOn(home, 'oven'),
    // Somebody lights the fire once the living room's lamps are on.
    isFireLit: levelOf(home, 'living') > 0,
  };
};

export const HousePicture = ({
  home,
  ...props
}: { home: Home } & CutawayHouseProps) => (
  <CutawayHouse {...pictureOf(home)} {...props} />
);

/** What a room is doing, in a line for a label's own words. */
const wordsOf = (home: Home, room: Room) => {
  const level = levelOf(home, room.id);
  return level ? `lamps at ${level}%` : 'lamps off';
};

const shortName = (name: string) => name.replace(/ room$/, '');

function RoomLabel({
  room,
  shown,
  isStill,
  style,
}: {
  room: Room;
  shown: Home;
  isStill?: boolean;
  style: CSSProperties;
}) {
  const { home } = useHome();
  const degrees = useDegrees();
  const [isOpened, setIsOpened] = useState(false);
  const warmth = temperatureOf(shown, room.id);
  const words = (
    <>
      {shortName(room.name)}{' '}
      {warmth !== undefined && <Span>{degrees(warmth)}</Span>}
    </>
  );
  // Another hour's house can be looked at, not run.
  if (isStill || shown !== home)
    return (
      <span className="room-label" style={style}>
        {words}
      </span>
    );
  return (
    <div className="room-place" style={style}>
      <Popover
        appendToBody
        position="auto"
        open={isOpened}
        onOpenChange={setIsOpened}
        contentClassName="room-card"
        trigger={
          <Button
            className="room-label"
            aria-label={`${room.name}, ${warmth === undefined ? '' : `${degrees(warmth)}, `}${wordsOf(shown, room)}`}
          >
            {words}
          </Button>
        }
      >
        <Popover.Header>{room.name}</Popover.Header>
        <Popover.Body>
          <div className="lamp-line">
            <strong>Lamps</strong>
            <span className="quiet">{levelOf(home, room.id) || 0}%</span>
          </div>
          <LampSlider roomId={room.id} />
          <Link className="text-link" to={`/rooms/${room.id}`}>
            Everything in here
          </Link>
        </Popover.Body>
      </Popover>
    </div>
  );
}

export function Stage({
  home,
  view = 'house',
  outlined,
  hasLabels,
  isStill,
  label,
  className,
  children,
}: {
  home: Home;
  view?: HouseView;
  /** Rooms to draw a line around, by the house's ids. */
  outlined?: readonly string[];
  hasLabels?: boolean;
  /** Labels to read, with nothing behind them to press. */
  isStill?: boolean;
  /** What the picture shows, for someone who can't see it. */
  label: string;
  className?: string;
  children?: ReactNode;
}) {
  const [x, y, width, height] = HOUSE_VIEWS[view];
  return (
    <div
      className={`stage${className ? ` ${className}` : ''}`}
      style={{ '--stage-ratio': width / height } as CSSProperties}
    >
      <div className="stage-fit">
        <HousePicture
          home={home}
          view={view}
          outlined={outlined && sceneRooms(outlined)}
          label={label}
        />
        {hasLabels &&
          home.rooms
            .filter(room => room.id !== 'porch')
            .map(room => {
              const place = sceneRoom(room.id);
              if (!place) return null;
              const [left, top, across] = ROOM_BOXES[place];
              // The garage's own lid hangs where the others' labels sit.
              const down =
                room.id === 'garage' ? 15 : room.id === 'study' ? 20 : 14;
              return (
                <RoomLabel
                  key={room.id}
                  room={room}
                  shown={home}
                  isStill={isStill}
                  style={{
                    left: `${((left + across / 2 - x) / width) * 100}%`,
                    top: `${((top + down - y) / height) * 100}%`,
                  }}
                />
              );
            })}
      </div>
      {children}
    </div>
  );
}

/** A label for the picture at some hour. */
export const stageLabel = (home: Home) =>
  `The house with its front wall off, at ${clock(home.at)}`;
