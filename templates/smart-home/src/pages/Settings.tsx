import { useRef, useState } from 'react';
import { z } from 'zod';
import {
  Button,
  Buttons,
  Column,
  Columns,
  Dropdown,
  Icon,
  Input,
  Modal,
  Numberinput,
  SegmentedControl,
  Select,
  Switch,
  toast,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { focusIfLost } from '../blocks/lost-focus';
import { OWN_ICONS } from '../composites/icons';
import { Page, Sheet } from '../composites/Page';
import { Row, Rows } from '../composites/Row';
import {
  QUIET,
  useDevices,
  useSettings,
  type Settings as Kept,
} from '../data/settings';
import { byCasey, clock, roomOf, useHome } from '../home';
import type { Device } from '../hub';

const ICONS: Record<Device['type'], string> = {
  lamp: 'lightbulb',
  lock: 'lock',
  door: 'door-closed',
  window: 'table-cells-large',
  garage: 'warehouse',
  blind: 'align-justify',
  climate: 'temperature-half',
  plug: 'plug',
  machine: 'plug',
  sensor: 'droplet',
  camera: 'video',
};

const iconOf = (device: Device) =>
  device.type === 'sensor'
    ? { leak: 'droplet', smoke: 'bell', parcel: 'box', car: 'car' }[
        device.reads
      ]
    : (OWN_ICONS[device.id] ?? ICONS[device.type]);

/** The ones a person looks after. A lamp or a thermometer is its room's. */
const isListed = ({ type, id }: Device) =>
  !['lamp', 'climate', 'door'].includes(type) && id !== 'parcel';

const isAmiss = (device: Device) =>
  !device.online || (device.battery ?? 100) < 15;

function stateOf(device: Device): string {
  if (!device.online)
    return `Not heard from since ${device.heard ? clock(device.heard) : 'yesterday'}`;
  if ((device.battery ?? 100) < 15) return 'Battery low, change it soon';
  const now =
    device.type === 'blind'
      ? device.down
        ? 'Down'
        : 'Up'
      : device.type === 'sensor' && device.reads === 'leak'
        ? device.on
          ? 'Wet'
          : 'Dry'
        : null;
  return now ? `${now}, answering` : 'Answering';
}

/** What needs a hand comes first, then what people look for by name. */
const FIRST_IDS = ['front-lock', 'garage-door', 'porch-camera', 'heat-pump'];
const rank = (device: Device) => {
  const at = FIRST_IDS.indexOf(device.id);
  return isAmiss(device) ? -1 : at < 0 ? FIRST_IDS.length : at;
};

const schema = z.object({
  name: z.string().trim().min(1, 'Give it a name you’d say out loud').max(40),
  roomId: z.string(),
});

/** A device's name and room, for one that's new or one that's moved. */
function DeviceForm({
  title,
  start,
  action,
  onSave,
  onClose,
}: {
  title: string;
  start: { name: string; roomId: string };
  action: string;
  onSave: (next: { name: string; roomId: string }) => void;
  onClose: () => void;
}) {
  const { home } = useHome();
  const form = useForm({ schema, defaultValues: start });
  return (
    <Modal
      active
      portal
      type="card"
      className="form-dialog"
      modalCardTitle={title}
      onClose={onClose}
    >
      <Form
        form={form}
        onSubmit={next => {
          onSave(next);
          onClose();
        }}
      >
        <Input label="Name" bind={form.field('name')} maxLength={40} />
        <Select label="Room" isFullwidth bind={form.field('roomId')}>
          {home.rooms.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
        <Buttons mt="5">
          <FormSubmit color="primary">{action}</FormSubmit>
          <Button type="button" onClick={onClose}>
            Cancel
          </Button>
        </Buttons>
      </Form>
    </Modal>
  );
}

/** How many of the house's devices show before the rest are asked for. */
const FIRST = 8;

function Devices() {
  const { home } = useHome();
  const { settings, changeDevice } = useSettings();
  const [roomId, setRoomId] = useState('every');
  const [isAll, setIsAll] = useState(false);
  const [edited, setEdited] = useState<Device | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const all = useDevices()
    .filter(
      device =>
        isListed(device) && (roomId === 'every' || device.roomId === roomId)
    )
    .sort(
      (a, b) => rank(a) - rank(b) || (a.battery ?? 100) - (b.battery ?? 100)
    );
  const shown = isAll || roomId !== 'every' ? all : all.slice(0, FIRST);
  const keep = (device: Device, next: Partial<Kept['devices'][string]>) =>
    changeDevice(device.id, {
      name: device.name,
      roomId: device.roomId,
      isGone: false,
      ...next,
    });
  return (
    <Sheet
      title="Devices"
      aside={
        <Select
          aria-label="Room"
          value={roomId}
          onChange={event => setRoomId(event.target.value)}
          fieldClassName="is-plain"
        >
          <option value="every">Every room</option>
          {home.rooms.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
      }
    >
      <div ref={listRef}>
        {all.length ? (
          <Rows label="Devices">
            {shown.map(device => (
              <Row
                key={device.id}
                icon={iconOf(device)}
                isTiled
                isWarning={isAmiss(device)}
                name={device.name}
                note={`${device.id.startsWith('heat-pump') ? 'Outside' : roomOf(home, device.roomId)?.name}. ${stateOf(device)}`}
              >
                <span className="quiet">
                  {device.battery === undefined
                    ? 'Wired'
                    : `${device.battery}%`}
                </span>
                <Dropdown
                  right
                  label={`${device.name}, ${roomOf(home, device.roomId)?.name}: more`}
                  icon={<Icon name="ellipsis" />}
                >
                  <Dropdown.Item onClick={() => setEdited(device)}>
                    Rename or move
                  </Dropdown.Item>
                  <Dropdown.Item
                    onClick={() => {
                      const was = settings.devices[device.id];
                      keep(device, { isGone: true });
                      toast.show({
                        message: `${device.name} removed`,
                        dismissible: false,
                        actionText: 'Undo',
                        actionType: 'warning',
                        duration: 8000,
                        onAction: () => changeDevice(device.id, was),
                      });
                      requestAnimationFrame(() =>
                        focusIfLost(listRef.current?.querySelector('button'))
                      );
                    }}
                  >
                    Remove
                  </Dropdown.Item>
                </Dropdown>
              </Row>
            ))}
          </Rows>
        ) : (
          <p className="quiet">Nothing of its own in this room.</p>
        )}
        {shown.length < all.length && (
          <Button isFullwidth mt="3" onClick={() => setIsAll(true)}>
            Show all {all.length}
          </Button>
        )}
      </div>
      {edited && (
        <DeviceForm
          title={`Rename or move ${edited.name}`}
          start={{ name: edited.name, roomId: edited.roomId }}
          action="Save"
          onSave={next => keep(edited, next)}
          onClose={() => setEdited(null)}
        />
      )}
    </Sheet>
  );
}

export function Settings() {
  const { run } = useHome();
  const { settings, change } = useSettings();
  const [isAdding, setIsAdding] = useState(false);
  return (
    <Page
      title="Settings"
      lead="The things in the house, and how the app treats them."
      action={
        <Button color="primary" onClick={() => setIsAdding(true)}>
          <Icon name="plus" />
          <span>Add a device</span>
        </Button>
      }
    >
      {isAdding && (
        <DeviceForm
          title="Add a device"
          start={{ name: '', roomId: 'kitchen' }}
          action="Look for it"
          onSave={({ name }) =>
            toast.show({
              message: `The demo’s hub found nothing called ${name}. A real one would pair with it here.`,
              duration: 8000,
            })
          }
          onClose={() => setIsAdding(false)}
        />
      )}
      <Columns isDesktop className="sheets is-loose">
        <Column>
          <Devices />
        </Column>
        <Column sizeDesktop="5">
          <Sheet title="Cameras">
            <Rows>
              <Row name="Keep clips for">
                <Select
                  aria-label="Keep clips for"
                  fieldClassName="is-plain"
                  value={settings.clipDays}
                  onChange={event =>
                    change({ clipDays: event.target.value as Kept['clipDays'] })
                  }
                >
                  <option value="7">7 days</option>
                  <option value="14">14 days</option>
                  <option value="30">30 days</option>
                </Select>
              </Row>
              <Row name="Shut the indoor camera" note="While anyone is home">
                <Switch
                  aria-label="Shut the indoor camera while anyone is home"
                  checked={settings.isIndoorCovered}
                  onChange={event => {
                    const covered = event.target.checked;
                    change({ isIndoorCovered: covered });
                    void run(
                      [{ deviceId: 'living-camera', set: { covered } }],
                      byCasey(
                        'camera',
                        `Living room camera ${covered ? 'shut' : 'opened'}`
                      ),
                      { isQuiet: true }
                    );
                  }}
                />
              </Row>
            </Rows>
          </Sheet>
          <Sheet title="Tell me about">
            <Rows>
              <Row name="A door left open" note="After 5 minutes">
                <Switch
                  aria-label="Tell me about a door left open"
                  checked={settings.tellsOpenDoors}
                  onChange={event =>
                    change({ tellsOpenDoors: event.target.checked })
                  }
                />
              </Row>
              <Row name="Low batteries">
                <Switch
                  aria-label="Tell me about low batteries"
                  checked={settings.tellsBatteries}
                  onChange={event =>
                    change({ tellsBatteries: event.target.checked })
                  }
                />
              </Row>
              <Row name="Quiet hours" note="Leaks still get through">
                <Select
                  aria-label="Quiet hours"
                  fieldClassName="is-plain"
                  value={settings.quiet}
                  onChange={event =>
                    change({ quiet: event.target.value as Kept['quiet'] })
                  }
                >
                  {Object.entries(QUIET).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </Row>
            </Rows>
          </Sheet>
          <Sheet title="How it reads">
            <Rows>
              <Row name="Temperature">
                <SegmentedControl
                  aria-label="Temperature"
                  value={settings.unit}
                  onChange={unit => change({ unit: unit as Kept['unit'] })}
                  mb="0"
                >
                  <SegmentedControl.Segment value="f">
                    °F
                  </SegmentedControl.Segment>
                  <SegmentedControl.Segment value="c">
                    °C
                  </SegmentedControl.Segment>
                </SegmentedControl>
              </Row>
              <Row
                name="Price of a kWh"
                note="In dollars, for every cost on the Energy page"
              >
                <Numberinput
                  aria-label="Price of a kWh, in dollars"
                  className="price"
                  compact
                  value={settings.price}
                  min={0}
                  max={5}
                  step={0.01}
                  onChange={price => change({ price })}
                />
              </Row>
            </Rows>
          </Sheet>
        </Column>
      </Columns>
    </Page>
  );
}
