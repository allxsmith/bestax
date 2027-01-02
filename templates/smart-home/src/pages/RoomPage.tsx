import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router';
import {
  Button,
  Column,
  Columns,
  Container,
  Icon,
  Section,
  Switch,
  Title,
} from '@allxsmith/bestax-bulma';
import { LineChart } from '@allxsmith/bestax-charts';
import { colorName, Colors } from '../composites/Colors';
import { CameraView } from '../composites/CameraView';
import { GRID } from '../composites/chart';
import { Entry } from '../composites/Entries';
import { HeatSet } from '../composites/HeatSet';
import { HoldToUnlock } from '../composites/HoldToUnlock';
import { OWN_ICONS } from '../composites/icons';
import { LampSlider } from '../composites/LampSlider';
import { Sheet, useTitle } from '../composites/Page';
import { Row, Rows } from '../composites/Row';
import { HousePicture, sceneRoom } from '../composites/Stage';
import { useIsPhone } from '../composites/useIsPhone';
import { since } from '../data/alerts';
import { useDegrees, useDevices, useSettings } from '../data/settings';
import {
  atHour,
  byCasey,
  clock,
  deviceOf,
  hourOf,
  lampsName,
  levelOf,
  ofType,
  roomOf,
  temperatureOf,
  useHome,
} from '../home';
import type { Change, Device, Happening, Room } from '../hub';
import { NotFound } from './NotFound';

/** Nothing to press on these, so the Energy page alone has them. */
const ALWAYS = ['fridge', 'heat-pump'];
const ORDER: Device['type'][] = [
  'lamp',
  'lock',
  'garage',
  'blind',
  'machine',
  'plug',
  'sensor',
  'window',
];

/** A room's one line: how warm, how long its lamps have been on, and what else is. */
function useRoomLine(room: Room) {
  const { home, today } = useHome();
  const degrees = useDegrees();
  const warmth = temperatureOf(home, room.id);
  const lamp = ofType(home, 'lamp', room.id).find(one => one.on);
  const lit = lamp && since(today, lamp.id, set => set.on === true);
  const machine = ofType(home, 'machine', room.id).find(
    one => one.on && one.setting
  );
  return [
    ...(warmth === undefined ? [] : [degrees(warmth)]),
    lamp
      ? `lamps on${lit ? ` since ${clock(lit).replace(/ [AP]M$/, '')}` : ''}`
      : 'lamps off',
    ...(machine ? [`${machine.name.toLowerCase()} on`] : []),
  ].join(', ');
}

/** When a device is next told something by a routine. */
function useNext(device: Device, key: 'down') {
  const { home, plan } = useHome();
  const next = plan.find(one =>
    one
      .changes(home)
      .some(
        (change: Change) =>
          change.deviceId === device.id && change.set[key] !== undefined
      )
  );
  return next ? clock(next.at) : null;
}

function BlindRow({ device }: { device: Device & { type: 'blind' } }) {
  const { run } = useHome();
  const next = useNext(device, 'down');
  const down = !device.down;
  return (
    <Row
      icon="align-justify"
      name={device.name}
      note={`${device.down ? 'Down' : `Up${next ? `, goes down at ${next}` : ''}`}`}
    >
      <Button
        onClick={() =>
          void run(
            [{ deviceId: device.id, set: { down } }],
            byCasey('routine', `Blind ${down ? 'lowered' : 'raised'}`)
          )
        }
      >
        {down ? 'Lower' : 'Raise'}
      </Button>
    </Row>
  );
}

const battery = (device: Device) =>
  device.battery === undefined ? '' : `, battery ${device.battery}%`;

/** One device, and the control its type has. */
function DeviceRow({ device }: { device: Device }) {
  const { home, today, run } = useHome();
  switch (device.type) {
    case 'lamp':
      return (
        <Row
          icon="lightbulb"
          name={device.name}
          note={device.on ? `${colorName(device)}, ${device.level}%` : 'Off'}
        >
          <Switch
            aria-label={device.name}
            checked={device.on}
            onChange={event =>
              void run(
                [{ deviceId: device.id, set: { on: event.target.checked } }],
                byCasey(
                  'lamp',
                  `${device.name} lamp ${event.target.checked ? 'on' : 'off'}`
                ),
                { isQuiet: true }
              )
            }
          />
        </Row>
      );
    case 'blind':
      return <BlindRow device={device} />;
    case 'machine':
    case 'plug': {
      const started = since(today, device.id, set => set.on === true);
      const setting = device.setting ? `${device.setting}, on` : 'On';
      return (
        <Row
          icon={OWN_ICONS[device.id] ?? 'plug'}
          name={device.name}
          note={
            device.on
              ? started
                ? `${setting} since ${clock(started)}`
                : setting
              : 'Off'
          }
        >
          <Button
            // An oven that isn't watched isn't turned on from a phone.
            disabled={!device.on && device.id === 'oven'}
            onClick={() =>
              void run(
                [{ deviceId: device.id, set: { on: !device.on } }],
                byCasey('machine', `${device.name} ${device.on ? 'off' : 'on'}`)
              )
            }
          >
            {device.on ? 'Turn off' : 'Turn on'}
          </Button>
        </Row>
      );
    }
    case 'sensor': {
      if (device.reads === 'car' || device.reads === 'parcel') return null;
      const isWell = !device.on && device.online;
      return (
        <Row
          icon={device.reads === 'leak' ? 'droplet' : 'bell'}
          name={device.name}
          note={
            device.online
              ? `${device.on ? 'Look now' : device.reads === 'leak' ? 'Dry' : 'Clear'}${battery(device)}`
              : `Not heard from since ${device.heard ? clock(device.heard) : 'yesterday'}`
          }
        >
          <Icon
            name={isWell ? 'circle-check' : 'circle-exclamation'}
            className={isWell ? 'is-well' : 'is-amiss'}
          />
        </Row>
      );
    }
    case 'window':
      // One that's shut has nothing to say. Before bed counts them all.
      return !device.open ? null : (
        <Row
          icon="table-cells-large"
          name="Window"
          note={`Open${battery(device)}`}
        >
          <Icon name="circle-exclamation" className="is-amiss" />
        </Row>
      );
    case 'garage':
      return (
        <Row
          icon="warehouse"
          name={device.name}
          note={
            device.open
              ? `Open since ${clock(since(today, device.id, set => set.open === true) ?? home.at)}`
              : 'Shut'
          }
        >
          <Button
            onClick={() =>
              void run(
                [{ deviceId: device.id, set: { open: !device.open } }],
                byCasey(
                  'door',
                  `Garage door ${device.open ? 'closed' : 'opened'}`
                )
              )
            }
          >
            {device.open ? 'Close it' : 'Open it'}
          </Button>
        </Row>
      );
    case 'lock':
      return (
        <Row
          icon="lock"
          name="Front door"
          note={`${device.locked ? 'Locked' : 'Unlocked'}${battery(device)}`}
        >
          <div className="row-hold">
            <HoldToUnlock />
          </div>
        </Row>
      );
    default:
      return null;
  }
}

function Warmth({ room }: { room: Room }) {
  const { home, today, houseAt } = useHome();
  const {
    settings: { unit },
  } = useSettings();
  const isPhone = useIsPhone();
  const heat = ofType(home, 'climate', room.id)[0];
  if (!heat) return null;
  const shown = (fahrenheit: number) =>
    unit === 'f' ? fahrenheit : ((fahrenheit - 32) * 5) / 9;
  const first = ofType(houseAt(0), 'climate', room.id)[0];
  let target = first?.target;
  const start: Pick<Happening, 'at' | 'changes'> | undefined = first && {
    at: atHour(home.at, 0),
    changes: [{ deviceId: heat.id, set: { temperature: first.temperature } }],
  };
  const readings = [...(start ? [start] : []), ...[...today].reverse()].flatMap(
    ({ at, changes }) => {
      const set = changes.find(change => change.deviceId === heat.id)?.set;
      if (!set) return [];
      target = set.target ?? target;
      if (set.temperature === undefined) return [];
      return [
        {
          time: clock(at).replace(':00', ''),
          hour: hourOf(at),
          in: shown(set.temperature),
          ...(heat.target !== undefined && { set: shown(target ?? 62) }),
        },
      ];
    }
  );
  const values = readings.flatMap(({ in: warm, set }) =>
    set === undefined ? [warm] : [warm, set]
  );
  // Lines a whole number of degrees apart, with the day inside them.
  const least = Math.min(...values) - 0.5;
  const most = Math.max(...values) + 0.5;
  const step = Math.max(1, Math.ceil((most - least) / 4));
  const low = Math.floor(least / step) * step;
  const high = Math.ceil(most / step) * step;
  const ticks = Array.from(
    { length: (high - low) / step + 1 },
    (_, at) => low + at * step
  );
  return (
    <Sheet
      title="Temperature today"
      aside={heat.target !== undefined && <HeatSet roomId={room.id} />}
    >
      <LineChart
        label={`${room.name}’s temperature since midnight`}
        data={readings}
        dataKey="time"
        series={[
          { name: 'in', label: room.name, color: 'var(--chart-2)' },
          ...(heat.target === undefined
            ? []
            : [
                {
                  name: 'set',
                  label: 'Set to',
                  color: 'var(--bulma-text-weak)',
                  strokeDasharray: '5 5',
                  curveType: 'stepAfter' as const,
                },
              ]),
        ]}
        hasLegend={heat.target !== undefined}
        legendPosition="top"
        gridProps={GRID}
        strokeWidth={2}
        hasDots={false}
        valueFormatter={value => value.toFixed(1)}
        unit="°"
        height={270}
        xAxisProps={{ interval: isPhone ? 11 : 5, tickMargin: 8 }}
        yAxisProps={{
          domain: [low, high],
          ticks,
          width: 40,
          tickFormatter: value => `${Math.round(value)}°`,
        }}
        chartProps={{ margin: { top: 8, right: 16, bottom: 0, left: 0 } }}
      />
    </Sheet>
  );
}

const BOTH: Record<number, string> = { 1: 'The lamp', 2: 'Both lamps' };

export function RoomPage() {
  const { id = '' } = useParams();
  const { home } = useHome();
  const room = roomOf(home, id);
  return room ? <ARoom key={room.id} room={room} /> : <NotFound />;
}

function ARoom({ room }: { room: Room }) {
  const chipsRef = useRef<HTMLElement>(null);
  // Brings the one picked into view along the row, and leaves the page alone.
  useEffect(() => {
    const chips = chipsRef.current;
    const chip = chips?.querySelector<HTMLElement>('[aria-current]');
    if (chips && chip)
      chips.scrollLeft =
        chip.offsetLeft - (chips.clientWidth - chip.offsetWidth) / 2;
  }, []);
  const { home, today } = useHome();
  const devices = useDevices();
  const line = useRoomLine(room);
  useTitle(room.name);
  const lamps = ofType(home, 'lamp', room.id);
  const level = levelOf(home, room.id);
  const isThere = (deviceId: string) =>
    deviceOf(home, deviceId)?.roomId === room.id;
  const here = today.filter(
    one =>
      one.title &&
      (one.roomId === room.id ||
        (one.kind === 'lamp' &&
          one.changes.some(change => isThere(change.deviceId))))
  );
  return (
    <Section className="page">
      <Container>
        <nav ref={chipsRef} className="chips" aria-label="Rooms">
          {home.rooms.map(one => (
            <Link
              key={one.id}
              to={`/rooms/${one.id}`}
              className="chip"
              aria-current={one.id === room.id ? 'page' : undefined}
            >
              {levelOf(home, one.id) > 0 && (
                <span className="lit-dot">
                  <span className="is-sr-only">Lamps on, </span>
                </span>
              )}
              {one.name}
            </Link>
          ))}
        </nav>
        <Columns isDesktop className="sheets">
          <Column>
            <div className="room-picture">
              {room.id === 'porch' ? (
                <CameraView
                  home={home}
                  kind="porch"
                  label="The porch, from its camera"
                />
              ) : (
                <HousePicture
                  home={home}
                  view={sceneRoom(room.id) ?? 'house'}
                  fit="cover"
                  label={`${room.name}, as it is now`}
                />
              )}
            </div>
          </Column>
          <Column sizeDesktop="5">
            <Sheet>
              <Title as="h1" size="1" mb="0">
                {room.name}
              </Title>
              <p className="quiet">{line}</p>
              <div className="lamp-line">
                <strong>{BOTH[lamps.length] ?? 'Every lamp'}</strong>
                <span className="quiet">{level ? `${level}%` : 'Off'}</span>
              </div>
              <LampSlider roomId={room.id} />
              <Colors roomId={room.id} />
              <Rows label={`In ${room.name}, with ${lampsName(home, room.id)}`}>
                {devices
                  .filter(
                    device =>
                      device.roomId === room.id && !ALWAYS.includes(device.id)
                  )
                  .sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type))
                  .map(device => (
                    <DeviceRow key={device.id} device={device} />
                  ))}
              </Rows>
            </Sheet>
          </Column>
        </Columns>
        <Columns isDesktop className="sheets">
          <Column>
            <Warmth room={room} />
          </Column>
          <Column sizeDesktop="5">
            <Sheet
              title="Here today"
              aside={
                <Link className="text-link" to="/history">
                  All history
                </Link>
              }
            >
              {here.length ? (
                <ul className="entries" role="list">
                  {here.map(one => (
                    <Entry key={one.id} happening={one} />
                  ))}
                </ul>
              ) : (
                <p className="quiet">Nothing out of the ordinary.</p>
              )}
            </Sheet>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
