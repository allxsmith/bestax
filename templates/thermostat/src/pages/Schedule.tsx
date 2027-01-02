import { useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import {
  Button,
  Buttons,
  DateTimeInput,
  Icon,
  Modal,
  Select,
  TimeInput,
  toast,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { DayPicks } from '../composites/DayPicks';
import { useHandOn } from '../composites/hooks';
import { Page, Sheet } from '../composites/Page';
import { Stepper } from '../composites/Stepper';
import { WeekBlocks, type Picked } from '../composites/WeekBlocks';
import { useHouse } from '../data/house';
import { count, useWords, weekday } from '../data/words';
import type { Week } from '../stat';
import {
  blocksOf,
  changeOn,
  DAY_END,
  daysWith,
  lift,
  QUARTER,
  type Block,
} from '../stat/blocks';
import {
  addDays,
  atMinutes,
  minutesOf,
  weekdayOf,
  WEEKDAYS,
} from '../stat/time';

/** Midnight ends a day as well as starting it. */
const endOf = (at: Date) => minutesOf(at) || DAY_END;

/** A time on any day, for a field that asks for the time alone. */
const timeOf = (minutes: number) => atMinutes(new Date(2027, 0, 4), minutes);

const blockSchema = z
  .object({
    from: z.date({ error: 'Pick when it starts' }),
    to: z.date({ error: 'Pick when it ends' }),
    target: z.number(),
    days: z.array(z.number()).min(1, 'Pick a day'),
  })
  .refine(({ from, to }) => endOf(to) > minutesOf(from), {
    path: ['to'],
    error: 'This has to be later than when it starts',
  });

/** The Undo on show. It puts a whole week back, so a later change closes it. */
let undo: string | undefined;

/** Puts the week away, and says so with an Undo. */
function useWeek() {
  const { house, send } = useHouse();
  const { week } = house.controls;
  return {
    week,
    setWeek: async (next: Week, message: string) => {
      if (undo) toast.close(undo);
      undo = undefined;
      if (!(await send({ controls: { week: next } }))) return;
      undo = toast.show({
        message,
        dismissible: false,
        actionText: 'Undo',
        actionType: 'warning',
        duration: 8000,
        onAction: () => void send({ controls: { week } }),
      });
    },
  };
}

/** A block's target, hours and days. `was` is the one it changes, if it changes one. */
function BlockForm({
  start,
  was,
  day,
  onDone,
  onRemove,
  action,
}: {
  start: Block;
  was: Block | null;
  /** The day it was picked on, which stays picked. */
  day?: number;
  onDone: (next: Block, days: number[]) => void;
  onRemove?: () => void;
  action: string;
}) {
  const { house } = useHouse();
  const { hourFormat } = useWords();
  const { week, low, high } = house.controls;
  const form = useForm({
    schema: blockSchema,
    defaultValues: {
      from: timeOf(start.from),
      to: timeOf(start.to),
      target: start.target,
      days: was ? daysWith(week, was) : day === undefined ? [] : [day],
    },
  });
  const [target, days] = useWatch({
    control: form.control,
    name: ['target', 'days'],
  });
  const time = {
    openOnFocus: false,
    hourFormat,
    incrementMinutes: QUARTER,
    locale: 'en-US',
    format: hourFormat === '12' ? 'h:mm A' : 'HH:mm',
  } as const;
  return (
    <Form
      form={form}
      className="block-form"
      onSubmit={next =>
        onDone(
          {
            from: minutesOf(next.from),
            to: endOf(next.to),
            target: next.target,
          },
          next.days
        )
      }
    >
      <div className="block-line">
        <strong>Target</strong>
        <Stepper
          label="Target"
          value={target}
          low={low}
          high={high}
          onChange={next => form.setValue('target', next)}
        />
      </div>
      <TimeInput
        label="Starts"
        horizontal
        bind={form.field('from')}
        {...time}
        // The day's first block starts it, and its last one ends it.
        disabled={was?.from === 0}
      />
      <TimeInput
        label="Ends"
        horizontal
        bind={form.field('to')}
        {...time}
        disabled={was?.to === DAY_END}
      />
      <div>
        <strong className="pick-label">{was ? 'Also on' : 'On'}</strong>
        <DayPicks
          label={was ? 'Also on' : 'On'}
          days={days}
          fixed={day}
          onChange={next =>
            form.setValue('days', next, {
              shouldValidate: form.formState.isSubmitted,
            })
          }
        />
        {form.formState.errors.days && (
          <p className="help is-wrong" role="alert">
            {form.formState.errors.days.message}
          </p>
        )}
      </div>
      <Buttons mt="2" mb="0">
        <FormSubmit color="primary" className="grows">
          {action}
        </FormSubmit>
        {onRemove && (
          <Button type="button" onClick={onRemove}>
            Remove
          </Button>
        )}
      </Buttons>
    </Form>
  );
}

const copySchema = z.object({
  from: z.string(),
  days: z.array(z.number()).min(1, 'Pick a day to copy it to'),
});

function CopyDay({ start, onClose }: { start: number; onClose: () => void }) {
  const { week, setWeek } = useWeek();
  const form = useForm({
    schema: copySchema,
    defaultValues: { from: String(start), days: [] as number[] },
  });
  const days = useWatch({ control: form.control, name: 'days' });
  return (
    <Modal
      active
      portal
      type="card"
      className="form-dialog"
      modalCardTitle="Copy a day"
      onClose={onClose}
    >
      <Form
        form={form}
        onSubmit={next => {
          const from = Number(next.from);
          void setWeek(
            week.map((day, at) => (next.days.includes(at) ? week[from] : day)),
            `${WEEKDAYS[from]} copied to ${count(next.days.length, 'day')}.`
          );
          onClose();
        }}
      >
        <Select label="Copy" isFullwidth bind={form.field('from')}>
          {WEEKDAYS.map((name, day) => (
            <option key={name} value={day}>
              {name}
            </option>
          ))}
        </Select>
        <strong className="pick-label">To</strong>
        <DayPicks
          label="To"
          days={days}
          onChange={next =>
            form.setValue('days', next, {
              shouldValidate: form.formState.isSubmitted,
            })
          }
        />
        {form.formState.errors.days && (
          <p className="help is-wrong" role="alert">
            {form.formState.errors.days.message}
          </p>
        )}
        <Buttons mt="5">
          <FormSubmit color="primary">Copy it</FormSubmit>
          <Button type="button" onClick={onClose}>
            Cancel
          </Button>
        </Buttons>
      </Form>
    </Modal>
  );
}

const MOMENT = {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
} as const;

function TimeAway() {
  const { house, now, send } = useHouse();
  const { hourFormat } = useWords();
  const { away: kept, low, high } = house.controls;
  // A trip that's over leaves the form free for the next one.
  const away = kept && kept.until > now ? kept : null;
  const schema = z
    .object({
      from: z.date({ error: 'Pick when you leave' }),
      until: z.date({ error: 'Pick when you’re back' }),
      target: z.number(),
    })
    .refine(({ from, until }) => until > from, {
      path: ['until'],
      error: 'This has to be later than when you leave',
    });
  const form = useForm({
    schema,
    defaultValues: away ?? {
      from: atMinutes(addDays(now, 1), 9 * 60),
      until: atMinutes(addDays(now, 3), 16 * 60),
      target: 58,
    },
  });
  const target = useWatch({ control: form.control, name: 'target' });
  const isOn = away !== null && away.from <= now;
  const sheetRef = useRef<HTMLDivElement>(null);
  const handOn = useHandOn();
  const moment = {
    openOnFocus: false,
    hourFormat,
    incrementMinutes: QUARTER,
    min: now,
    locale: 'en-US',
    format: { ...MOMENT, hour12: hourFormat === '12' },
    position: 'top-left',
  } as const;
  return (
    <Sheet
      ref={sheetRef}
      tabIndex={-1}
      className="away"
      title="Time away"
      lead={
        isOn
          ? 'You’re away now. The schedule picks up again when you’re back.'
          : 'For a trip you’ve planned. The schedule picks up again when you’re back, and you can end it early.'
      }
    >
      <Form
        form={form}
        className="away-form"
        onSubmit={next => {
          void send({ controls: { away: next } }).then(
            isSet =>
              isSet &&
              toast.show({
                message: `Set. It keeps the house at the target you picked from ${weekday(next.from)}.`,
              })
          );
        }}
      >
        <DateTimeInput label="From" bind={form.field('from')} {...moment} />
        <DateTimeInput label="Until" bind={form.field('until')} {...moment} />
        <div>
          <strong className="pick-label">Keep it at</strong>
          <Stepper
            label="Keep it at"
            value={target}
            low={low}
            high={high}
            onChange={next => form.setValue('target', next)}
          />
        </div>
        <Buttons mb="0">
          <FormSubmit color="primary">{away ? 'Save it' : 'Set it'}</FormSubmit>
          {away && (
            <Button
              type="button"
              onClick={() =>
                handOn(
                  () => void send({ controls: { away: null } }),
                  () => sheetRef.current
                )
              }
            >
              {isOn ? 'End it now' : 'Call it off'}
            </Button>
          )}
        </Buttons>
      </Form>
    </Sheet>
  );
}

export function Schedule() {
  const { now } = useHouse();
  const { clock, degrees } = useWords();
  const { week, setWeek } = useWeek();
  const today = weekdayOf(now);
  const [picked, setPicked] = useState<Picked>(() => ({
    day: today,
    at: minutesOf(now),
  }));
  const [open, setOpen] = useState<'add' | 'copy' | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const handOn = useHandOn();
  const blocks = blocksOf(week[picked.day]);
  const block =
    blocks.find(one => one.from <= picked.at && picked.at < one.to) ??
    blocks[0];
  const words = (one: Block) =>
    `${degrees(one.target)} from ${clock(one.from)}`;
  return (
    <Page
      title="Schedule"
      heading="The week, as you’ve set it"
      lead="You set it, and it does that and nothing else. Press a block to change it, or drag its edge."
      action={
        <Buttons mb="0">
          <Button onClick={() => setOpen('copy')}>Copy a day</Button>
          <Button color="primary" onClick={() => setOpen('add')}>
            <Icon name="plus" size="small" />
            <span>Add a block</span>
          </Button>
        </Buttons>
      }
    >
      <div className="sheets is-schedule">
        <Sheet>
          <WeekBlocks
            week={week}
            picked={{ day: picked.day, at: block.from }}
            onPick={next => {
              setPicked(next);
              // Where the editor is under the week, it's brought up.
              if (window.matchMedia('(max-width: 1023px)').matches)
                editorRef.current?.focus();
            }}
            onDrag={(day, was, next) =>
              void setWeek(
                changeOn(week, [day], was, next),
                `${WEEKDAYS[day]}: ${words(next)}.`
              )
            }
          />
          <p className="now-key">
            Now, {weekday(now)} {clock(now)}
          </p>
        </Sheet>
        <div ref={editorRef} tabIndex={-1} className="editor">
          <Sheet title={block.name} lead={WEEKDAYS[picked.day]}>
            <BlockForm
              // Another block is another form, and so is one on other days.
              key={`${picked.day} ${block.from} ${block.to} ${block.target} on ${daysWith(week, block)}`}
              start={block}
              was={block}
              day={picked.day}
              action="Save"
              // What it becomes is another form, so the editor has the focus.
              onDone={(next, days) =>
                handOn(
                  () => {
                    void setWeek(
                      changeOn(week, days, block, next),
                      `${count(days.length, 'day')} changed: ${words(next)}.`
                    );
                    setPicked({ day: picked.day, at: next.from });
                  },
                  () => editorRef.current
                )
              }
              onRemove={
                blocks.length > 1
                  ? () => {
                      const on = daysWith(week, block);
                      handOn(
                        () =>
                          void setWeek(
                            week.map((day, at) =>
                              on.includes(at) ? lift(day, block) : day
                            ),
                            `${block.name} removed from ${count(on.length, 'day')}.`
                          ),
                        () => editorRef.current
                      );
                    }
                  : undefined
              }
            />
          </Sheet>
        </div>
      </div>
      <TimeAway />
      {open === 'copy' && (
        <CopyDay start={picked.day} onClose={() => setOpen(null)} />
      )}
      {open === 'add' && (
        <Modal
          active
          portal
          type="card"
          className="form-dialog"
          modalCardTitle="Add a block"
          onClose={() => setOpen(null)}
        >
          <BlockForm
            start={{ from: 12 * 60, to: 13 * 60, target: block.target }}
            was={null}
            action="Add it"
            onDone={(next, days) => {
              void setWeek(
                changeOn(week, days, null, next),
                `Added on ${count(days.length, 'day')}: ${words(next)}.`
              );
              setOpen(null);
            }}
          />
        </Modal>
      )}
    </Page>
  );
}
