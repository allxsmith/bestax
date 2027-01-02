import { useState } from 'react';
import { z } from 'zod';
import {
  Button,
  Buttons,
  Icon,
  IconButton,
  Input,
  Modal,
  Numberinput,
  SegmentedControl,
  Select,
  Switch,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { Page, Sheet } from '../composites/Page';
import { Row, Rows } from '../composites/Row';
import { Stepper } from '../composites/Stepper';
import { useHouse } from '../data/house';
import { useSettings } from '../data/settings';
import { filterDue, serviceDue } from '../data/upkeep';
import { longDay, monthName, useWords } from '../data/words';
import { GapRow } from '../features/Auto';
import type { Controls, Room } from '../stat';
import { isSameDay } from '../stat/time';

const RESTS = [3, 5, 8, 10];
const EVERY = [30, 60, 90, 180, 365];

function Limits() {
  const { house, send } = useHouse();
  const { low, high, gap, rest } = house.controls;
  const set = (controls: Partial<Controls>) => void send({ controls });
  return (
    <Sheet
      title="Limits"
      lead="Nobody can set a room past these, here or on the wall."
    >
      <Rows>
        <Row name="Never below">
          <Stepper
            label="Never below"
            value={low}
            low={45}
            high={high - 5}
            onChange={next => set({ low: next })}
          />
        </Row>
        <Row name="Never above">
          <Stepper
            label="Never above"
            value={high}
            low={low + 5}
            high={90}
            onChange={next => set({ high: next })}
          />
        </Row>
        <GapRow gap={gap} onChange={next => set({ gap: next })} />
        <Row name="Rest between starts" note="Saves wear on the heat pump">
          <Select
            aria-label="Rest between starts"
            fieldClassName="is-plain"
            value={rest}
            onChange={event => set({ rest: Number(event.target.value) })}
          >
            {RESTS.map(minutes => (
              <option key={minutes} value={minutes}>
                {minutes} min
              </option>
            ))}
          </Select>
        </Row>
      </Rows>
    </Sheet>
  );
}

const helpSchema = z.object({
  name: z.string().trim().min(1, 'Say who to call').max(40),
  phone: z.string().trim().min(3, 'Give a number to call').max(24),
});

function HelpForm({ onClose }: { onClose: () => void }) {
  const { settings, change } = useSettings();
  const form = useForm({ schema: helpSchema, defaultValues: settings.help });
  return (
    <Modal
      active
      portal
      type="card"
      className="form-dialog"
      modalCardTitle="Who to call"
      onClose={onClose}
    >
      <Form
        form={form}
        onSubmit={help => {
          change({ help });
          onClose();
        }}
      >
        <Input label="Name" bind={form.field('name')} maxLength={40} />
        <Input
          label="Phone"
          type="tel"
          bind={form.field('phone')}
          maxLength={24}
        />
        <Buttons mt="5">
          <FormSubmit color="primary">Save</FormSubmit>
          <Button type="button" onClick={onClose}>
            Cancel
          </Button>
        </Buttons>
      </Form>
    </Modal>
  );
}

function Reminders() {
  const { now } = useHouse();
  const { settings, change } = useSettings();
  const [isCalling, setIsCalling] = useState(false);
  // What each date was before today's press, to put back.
  const [was, setWas] = useState<{ filterChanged?: Date; serviced?: Date }>({});
  const { filterChanged, filterEvery, serviced, help } = settings;
  const due = serviceDue(settings);
  const done = (key: 'filterChanged' | 'serviced', label: string) => {
    const before = was[key];
    return before && isSameDay(settings[key], now) ? (
      <Button
        onClick={() => {
          change({ [key]: before });
          setWas({ ...was, [key]: undefined });
        }}
      >
        Undo
      </Button>
    ) : (
      <Button
        onClick={() => {
          setWas({ ...was, [key]: settings[key] });
          change({ [key]: now });
        }}
      >
        {label}
      </Button>
    );
  };
  return (
    <Sheet title="Reminders" lead="Counted in days from when you last did it.">
      <Rows>
        <Row
          name="Filter"
          note={`Changed ${longDay(filterChanged)}. Due ${longDay(filterDue(settings))}.`}
        >
          {done('filterChanged', 'I changed it')}
        </Row>
        <Row name="Remind me every">
          <Select
            aria-label="Remind me every"
            fieldClassName="is-plain"
            value={filterEvery}
            onChange={event =>
              change({ filterEvery: Number(event.target.value) })
            }
          >
            {EVERY.map(days => (
              <option key={days} value={days}>
                {days} days
              </option>
            ))}
          </Select>
        </Row>
        <Row
          name="Heat pump service"
          note={`Last done ${longDay(serviced)}. Due ${due.getFullYear() === now.getFullYear() ? 'this' : 'next'} ${monthName(due)}.`}
        >
          {done('serviced', 'It’s done')}
        </Row>
        <Row name="Call for help" note={`${help.name}, ${help.phone}`}>
          <IconButton
            icon={<Icon name="pen" size="small" />}
            aria-label="Change who to call"
            onClick={() => setIsCalling(true)}
          />
        </Row>
      </Rows>
      {isCalling && <HelpForm onClose={() => setIsCalling(false)} />}
    </Sheet>
  );
}

function HowItReads() {
  const { settings, change } = useSettings();
  return (
    <Sheet title="How it reads">
      <Rows>
        <Row name="Temperature">
          <SegmentedControl
            aria-label="Temperature"
            value={settings.unit}
            onChange={unit => change({ unit: unit as 'f' | 'c' })}
            mb="0"
          >
            <SegmentedControl.Segment value="f">°F</SegmentedControl.Segment>
            <SegmentedControl.Segment value="c">°C</SegmentedControl.Segment>
          </SegmentedControl>
        </Row>
        <Row name="Clock">
          <SegmentedControl
            aria-label="Clock"
            value={settings.clock}
            onChange={clock => change({ clock: clock as '12' | '24' })}
            mb="0"
          >
            <SegmentedControl.Segment value="12">
              12 hour
            </SegmentedControl.Segment>
            <SegmentedControl.Segment value="24">
              24 hour
            </SegmentedControl.Segment>
          </SegmentedControl>
        </Row>
        <Row
          name="Price of a kWh"
          note="In cents. Used for every cost on the Energy page"
        >
          <Numberinput
            aria-label="Price of a kWh, in cents"
            value={Math.round(settings.price * 100)}
            min={0}
            max={500}
            step={1}
            onChange={cents => change({ price: cents / 100 })}
            className="price"
            compact
          />
        </Row>
      </Rows>
    </Sheet>
  );
}

const roomSchema = z.object({
  name: z.string().trim().min(1, 'Give it a name you’d say out loud').max(24),
  offset: z.coerce.number<string>(),
});

function RoomForm({ room, onClose }: { room: Room; onClose: () => void }) {
  const { send } = useHouse();
  const { apart } = useWords();
  const form = useForm({
    schema: roomSchema,
    defaultValues: { name: room.name, offset: String(room.offset) },
  });
  return (
    <Modal
      active
      portal
      type="card"
      className="form-dialog"
      modalCardTitle={room.name}
      onClose={onClose}
    >
      <Form
        form={form}
        onSubmit={set => {
          void send({ roomId: room.id, set });
          onClose();
        }}
      >
        <Input label="Name" bind={form.field('name')} maxLength={24} />
        <Select label="Kept at" isFullwidth bind={form.field('offset')}>
          {[6, 4, 2, 0, -2, -4, -6, -8, -10].map(offset => (
            <option key={offset} value={offset}>
              {offset
                ? `${apart(Math.abs(offset))} ${offset < 0 ? 'under' : 'over'} the schedule`
                : 'The schedule’s target'}
            </option>
          ))}
        </Select>
        <Buttons mt="5">
          <FormSubmit color="primary">Save</FormSubmit>
          <Button type="button" onClick={onClose}>
            Cancel
          </Button>
        </Buttons>
      </Form>
    </Modal>
  );
}

function Rooms() {
  const { house, send } = useHouse();
  const { apart } = useWords();
  const [edited, setEdited] = useState<Room | null>(null);
  return (
    <Sheet title="Rooms and the wall">
      <Rows>
        {house.rooms.map(room => (
          <Row
            key={room.id}
            name={room.name}
            note={`${room.offset ? `${apart(Math.abs(room.offset))} ${room.offset < 0 ? 'under' : 'over'} the schedule. ` : ''}${room.battery < 15 ? `Sensor battery at ${room.battery}%, change it soon` : 'Sensor battery fine'}`}
          >
            <Button
              aria-label={`Change: ${room.name}`}
              onClick={() => setEdited(room)}
            >
              Change
            </Button>
          </Row>
        ))}
        <Row
          name="Lock the buttons on the wall"
          note="People there can read it, not change it"
        >
          <Switch
            aria-label="Lock the buttons on the wall"
            checked={house.controls.isLocked}
            onChange={event =>
              void send({ controls: { isLocked: event.target.checked } })
            }
          />
        </Row>
      </Rows>
      {edited && <RoomForm room={edited} onClose={() => setEdited(null)} />}
    </Sheet>
  );
}

export function Settings() {
  return (
    <Page title="Settings">
      <div className="sheets is-loose">
        <Limits />
        <Reminders />
        <HowItReads />
        <Rooms />
      </div>
    </Page>
  );
}
