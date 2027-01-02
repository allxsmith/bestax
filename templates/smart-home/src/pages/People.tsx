import { useRef, useState } from 'react';
import { z } from 'zod';
import {
  Avatar,
  Box,
  Button,
  Buttons,
  Checkbox,
  Checkboxes,
  Column,
  Columns,
  DescriptionList,
  Dialog,
  Icon,
  Input,
  Modal,
  QRCode,
  Select,
  Title,
  toast,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { focusIfLost } from '../blocks/lost-focus';
import { Page, Sheet } from '../composites/Page';
import {
  dayName,
  FAMILY,
  goodFor,
  isGoodOn,
  usePasses,
  type Pass,
} from '../data/people';
import { clock, monthDay, useHome } from '../home';
import { newId } from '../home/ids';

const OPENS = 6;
const SHUTS = 22;
const COLORS = [
  'var(--chart-1)',
  'var(--chart-3)',
  'var(--chart-2)',
  'var(--chart-4)',
];

/** The next seven days of a pass, each from 6 AM at the top to 10 PM. */
function Week({ pass, color }: { pass: Pass; color: string }) {
  const { now } = useHome();
  const days = Array.from(
    { length: 7 },
    (_, at) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + at)
  );
  const y = (hour: number) =>
    ((Math.min(SHUTS, Math.max(OPENS, hour)) - OPENS) / (SHUTS - OPENS)) * 100;
  return (
    <ol className="week" role="list" aria-label={`${pass.name}, this week`}>
      {days.map((day, at) => {
        const isGood = isGoodOn(pass, day);
        return (
          <li key={day.getTime()}>
            <span className="week-day">
              {isGood && (
                <span
                  style={{
                    top: `${y(pass.from)}%`,
                    height: `${Math.max(8, y(pass.to) - y(pass.from))}%`,
                    background: color,
                  }}
                />
              )}
            </span>
            <span className={at ? 'quiet' : 'is-today'}>
              {at ? dayName(day) : 'Today'}
              <span className="is-sr-only">{isGood ? ', yes' : ', no'}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const HOURS = Array.from({ length: 33 }, (_, at) => 6 + at / 2);
const WEEK = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const schema = z
  .object({
    name: z.string().trim().min(1, 'Say who it’s for').max(40),
    note: z.string().trim().max(60),
    days: z.array(z.string()).min(1, 'Pick at least one day'),
    from: z.string(),
    to: z.string(),
  })
  .refine(({ from, to }) => Number(to) > Number(from), {
    path: ['to'],
    error: 'This has to be later than when it starts',
  });

const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const randomOf = (from: string, length: number) =>
  Array.from(
    crypto.getRandomValues(new Uint32Array(length)),
    number => from[number % from.length]
  ).join('');

function NewPass({
  onClose,
  onMade,
}: {
  onClose: () => void;
  onMade: (pass: Pass) => void;
}) {
  const form = useForm({
    schema,
    defaultValues: {
      name: '',
      note: '',
      days: ['1', '2', '3', '4', '5'],
      from: '9',
      to: '11',
    },
  });
  return (
    <Modal
      active
      portal
      type="card"
      className="form-dialog"
      modalCardTitle="New pass"
      onClose={onClose}
    >
      <Form
        form={form}
        onSubmit={({ name, note, days, from, to }) =>
          onMade({
            id: newId(),
            name,
            note: note || 'A guest',
            days: days.map(Number),
            from: Number(from),
            to: Number(to),
            until: null,
            isOnce: false,
            lastUsed: null,
            code: `candlewren:front-door:${randomOf(letters, 4)}-${randomOf(letters, 4)}-${randomOf(letters, 4)}`,
            digits: randomOf('0123456789', 4),
          })
        }
      >
        <Input label="Who it’s for" bind={form.field('name')} maxLength={40} />
        <Input
          label="What for"
          placeholder="Watering the plants"
          bind={form.field('note')}
          maxLength={60}
        />
        <Checkboxes label="Good on" bind={form.field('days')}>
          {WEEK.map((day, at) => (
            <Checkbox key={day} value={String(at)}>
              {day}
            </Checkbox>
          ))}
        </Checkboxes>
        <Columns isMobile gap="2">
          <Column>
            <Select label="From" isFullwidth bind={form.field('from')}>
              {HOURS.map(hour => (
                <option key={hour} value={hour}>
                  {clock(hour)}
                </option>
              ))}
            </Select>
          </Column>
          <Column>
            <Select label="To" isFullwidth bind={form.field('to')}>
              {HOURS.map(hour => (
                <option key={hour} value={hour}>
                  {clock(hour)}
                </option>
              ))}
            </Select>
          </Column>
        </Columns>
        <Buttons mt="5">
          <FormSubmit color="primary">Make the pass</FormSubmit>
          <Button type="button" onClick={onClose}>
            Cancel
          </Button>
        </Buttons>
      </Form>
    </Modal>
  );
}

export function People() {
  const { passes, add, remove } = usePasses();
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const picked = passes.find(pass => pass.id === pickedId) ?? passes[0];
  const until = picked?.until
    ? monthDay(new Date(`${picked.until}T00:00`))
    : 'You cancel it';
  const first = picked?.name.split(' ')[0];
  return (
    <Page
      title="People"
      heading="People and keys"
      lead="Who lives here, and who can let themselves in this week."
      action={
        <Button color="primary" onClick={() => setIsAdding(true)}>
          <Icon name="plus" />
          <span>New pass</span>
        </Button>
      }
    >
      {isAdding && (
        <NewPass
          onClose={() => setIsAdding(false)}
          onMade={pass => {
            add(pass);
            setPickedId(pass.id);
            setIsAdding(false);
          }}
        />
      )}
      <Columns className="sheets">
        {FAMILY.map(({ initials, name, role, may }) => (
          <Column key={name}>
            <Box className="person">
              <Avatar initials={initials} size={48} />
              <div>
                <Title as="h2" size="6" mb="0">
                  {name}
                </Title>
                <p className="quiet">{role}</p>
                <p className="person-may">{may}</p>
              </div>
            </Box>
          </Column>
        ))}
      </Columns>
      <Columns isDesktop className="sheets">
        <Column>
          <Sheet
            title="Who can come in, and when"
            aside={
              <span className="quiet is-wide">
                6 AM at the top, 10 PM at the bottom
              </span>
            }
          >
            <div className="passes" ref={listRef}>
              {passes.map((pass, at) => (
                <div key={pass.id} className="pass">
                  <div>
                    <Button
                      color="text"
                      className="pass-name"
                      aria-pressed={pass.id === picked?.id}
                      onClick={() => setPickedId(pass.id)}
                    >
                      {pass.name}
                    </Button>
                    <p className="quiet">
                      {pass.note},{' '}
                      {goodFor(pass).replace(/^./, one => one.toLowerCase())}
                    </p>
                  </div>
                  <Week pass={pass} color={COLORS[at % COLORS.length]} />
                </div>
              ))}
              {!passes.length && (
                <p className="quiet">Only the family, for now.</p>
              )}
            </div>
          </Sheet>
          <Sheet title="At the door this week">
            <DescriptionList className="visits">
              <DescriptionList.Item
                label="Marnie Tull"
                value="4 visits, about 2 hours each"
              />
              <DescriptionList.Item
                label="Opal Miller"
                value="Sunday, 10:12 AM to 4:30 PM"
              />
              <DescriptionList.Item
                label="Otto"
                value="Home by 3:40 every day"
              />
            </DescriptionList>
          </Sheet>
        </Column>
        <Column sizeDesktop="4">
          {picked && (
            <Sheet title={`Pass for ${picked.name}`}>
              <p className="quiet">
                {first} can scan this at the door, or type{' '}
                <strong>{picked.digits}</strong>.
              </p>
              <div className="code">
                <QRCode
                  value={picked.code}
                  size={176}
                  label={`The pass for ${picked.name}, as a code to scan`}
                />
              </div>
              <DescriptionList className="facts" orientation="horizontal">
                <DescriptionList.Item label="Opens" value="Front door only" />
                <DescriptionList.Item label="Good" value={goodFor(picked)} />
                <DescriptionList.Item label="Until" value={until} />
                <DescriptionList.Item
                  label="Last used"
                  value={picked.lastUsed ?? 'Not yet'}
                />
              </DescriptionList>
              <div className="pass-actions">
                <Button
                  color="primary"
                  onClick={() =>
                    toast.show({
                      message: `The demo sends nothing. A real one would text ${first} the code.`,
                      duration: 6000,
                    })
                  }
                >
                  Send it
                </Button>
                <Button className="is-amiss" onClick={() => setIsAsking(true)}>
                  Cancel pass
                </Button>
              </div>
            </Sheet>
          )}
        </Column>
      </Columns>
      {picked && (
        <Dialog
          portal
          isOpen={isAsking}
          type="danger"
          title={`Cancel ${picked.name}’s pass?`}
          message="The code and the digits stop working at once. You’d make a new one to let them in again."
          confirmText="Cancel the pass"
          cancelText="Keep it"
          onConfirm={() => {
            setIsAsking(false);
            remove(picked.id);
            setPickedId(null);
            requestAnimationFrame(() =>
              focusIfLost(listRef.current?.querySelector('button'))
            );
          }}
          onCancel={() => setIsAsking(false)}
        />
      )}
    </Page>
  );
}
