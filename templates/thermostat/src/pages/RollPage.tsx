import { useRef, useState } from 'react';
import { z } from 'zod';
import {
  Box,
  Button,
  Buttons,
  DateTimeInput,
  Flex,
  Icon,
  Input,
  Modal,
  SegmentedControl,
  Skeleton,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { DayRoll } from '../composites/DayRoll';
import { useHandOn, useIsPhone } from '../composites/hooks';
import { PENS } from '../composites/Key';
import { Page, Sheet } from '../composites/Page';
import { Roll, type RollMark } from '../composites/Roll';
import { Row, Rows } from '../composites/Row';
import { Turner } from '../composites/Turner';
import { storiesIn } from '../data/stories';
import { useHouse, useReadings } from '../data/house';
import { useNotes } from '../data/notes';
import {
  longDay,
  monthName,
  shortDay,
  shortWeekday,
  useWords,
  weekday,
} from '../data/words';
import type { Reading, Room } from '../stat';
import { settingAt } from '../stat/plan';
import {
  addDays,
  daysBetween,
  HOUR,
  justBefore,
  midnightOf,
} from '../stat/time';

type Span = 'day' | 'week' | 'month';
const SPANS: Record<Span, string> = {
  day: 'Day',
  week: 'Week',
  month: 'Month',
};

/** The days a span covers, `back` spans before the one now is in. */
function rangeOf(span: Span, back: number, now: Date) {
  const midnight = midnightOf(now);
  if (span === 'month') {
    const from = new Date(now.getFullYear(), now.getMonth() - back, 1);
    return { from, to: new Date(from.getFullYear(), from.getMonth() + 1, 1) };
  }
  const length = span === 'day' ? 1 : 7;
  const from = addDays(midnight, 1 - length * (back + 1));
  return { from, to: addDays(from, length) };
}

function headingOf(span: Span, from: Date, to: Date, back: number) {
  const end = addDays(to, -1);
  if (span === 'day')
    return back
      ? `${weekday(from)}, ${longDay(from)}, on one strip of paper`
      : 'The house’s day on one strip of paper';
  if (span === 'month')
    return `The house’s ${monthName(from)} on one strip of paper`;
  return back
    ? `${shortDay(from)} to ${shortDay(end)} on one strip of paper`
    : 'The house’s week on one strip of paper';
}

const schema = z.object({
  text: z.string().trim().min(1, 'Write a word or two').max(32),
  at: z.date({ error: 'Pick when it was' }),
});

function WriteOnIt({ start, onClose }: { start: Date; onClose: () => void }) {
  const { house, now } = useHouse();
  const { hourFormat } = useWords();
  const { write } = useNotes();
  const form = useForm({ schema, defaultValues: { text: '', at: start } });
  return (
    <Modal
      active
      portal
      type="card"
      className="form-dialog"
      modalCardTitle="Write on the roll"
      onClose={onClose}
    >
      <Form
        form={form}
        onSubmit={next => {
          write(next);
          onClose();
        }}
      >
        <Input
          label="What happened"
          bind={form.field('text')}
          maxLength={32}
          placeholder="Snow, four inches"
        />
        <DateTimeInput
          label="When"
          bind={form.field('at')}
          openOnFocus={false}
          hourFormat={hourFormat}
          incrementMinutes={10}
          min={house.since}
          max={now}
          locale="en-US"
          format={{
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: hourFormat === '12',
          }}
        />
        <Buttons mt="5">
          <FormSubmit color="primary">Write it</FormSubmit>
          <Button type="button" onClick={onClose}>
            Cancel
          </Button>
        </Buttons>
      </Form>
    </Modal>
  );
}

/** Some days on one strip, each ruled at its midnight. */
function DaysRoll({
  room,
  readings,
  from,
  to,
  marks,
  isMonth,
}: {
  room: Room;
  readings: readonly Reading[];
  from: Date;
  to: Date;
  marks: readonly RollMark[];
  isMonth: boolean;
}) {
  const { house, now } = useHouse();
  const isPhone = useIsPhone();
  const days = daysBetween(from, to);
  const isNow = from <= now && now < to;
  const on = <T extends { at: Date }>(list: readonly T[]) =>
    list.filter(({ at }) => at >= from && at < to);
  return (
    <Roll
      label={`${room.name}, ${shortDay(from)} to ${shortDay(addDays(to, -1))}`}
      readings={on(readings)}
      from={from}
      // Past midnight, so the night ahead is there to see.
      to={
        isNow && !isMonth && !isPhone ? new Date(to.getTime() + 10 * HOUR) : to
      }
      height={isPhone ? 330 : 460}
      ticks={Array.from({ length: days }, (_, index) => {
        const at = addDays(from, index);
        return {
          at,
          name: shortDay(at),
          label: isMonth
            ? days < 10 || index % 5 === 0
              ? String(at.getDate())
              : ''
            : `${shortWeekday(at)} ${at.getDate()}`,
        };
      })}
      marks={on(marks)}
      ahead={
        isNow && !isMonth
          ? at => settingAt(house.controls, room, at).target
          : undefined
      }
      hasPens={isNow && !isPhone}
      isByDay={isMonth && !isPhone}
    />
  );
}

/** A strip cut into lengths a phone can show, the newest first. */
function lengths(from: Date, to: Date, days: number) {
  const list: { from: Date; to: Date }[] = [];
  for (let end = to; end > from; end = addDays(end, -days)) {
    const begin = addDays(end, -days);
    list.push({ from: begin < from ? from : begin, to: end });
  }
  return list;
}

export function RollPage() {
  const { house, now } = useHouse();
  const words = useWords();
  const { notes, remove } = useNotes();
  const isPhone = useIsPhone();
  const [span, setSpan] = useState<Span>('week');
  const [back, setBack] = useState(0);
  const [isWriting, setIsWriting] = useState(false);
  const writtenRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const handOn = useHandOn();
  const [room] = house.rooms;
  const { from, to } = rangeOf(span, back, now);
  const isNow = from <= now && now < to;
  const readings = useReadings(room.id, from, isNow ? now : justBefore(to));
  const written = notes
    .filter(({ at }) => at >= from && at < to)
    .toSorted((a, b) => a.at.getTime() - b.at.getTime());
  const { marks, stories } = readings?.length
    ? storiesIn(readings, span, words, isNow)
    : { marks: [], stories: [] };
  const all = [...marks, ...written];
  const hasEarlier = from > house.since;
  const strips =
    isPhone && span !== 'day'
      ? lengths(
          from,
          isNow && span === 'month' ? addDays(midnightOf(now), 1) : to,
          span === 'week' ? 2 : 7
        )
      : [{ from, to }];
  return (
    <Page
      title="The roll"
      heading={headingOf(span, from, to, back)}
      lead="Before there were apps, a pen drew the temperature on a roll of paper and people wrote on it. This is that roll: a pen for inside, a pen for outside, the target ruled across it, the hours the heat ran along the foot, and your notes in the margin."
      action={
        <SegmentedControl
          aria-label="Show"
          value={span}
          onChange={value => {
            setSpan(value as Span);
            setBack(0);
          }}
          mb="0"
        >
          {Object.entries(SPANS).map(([value, name]) => (
            <SegmentedControl.Segment key={value} value={value}>
              {name}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      }
    >
      <Flex
        ref={headRef}
        tabIndex={-1}
        className="roll-head"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap="2"
        mb="3"
      >
        {PENS}
        <Flex gap="2">
          <Turner
            of={span}
            back={back}
            hasEarlier={hasEarlier}
            onTurn={setBack}
          />
          <Button onClick={() => setIsWriting(true)}>
            <Icon name="pen" size="small" />
            <span>Write on it</span>
          </Button>
        </Flex>
      </Flex>
      {span === 'day' ? (
        <DayRoll
          room={room}
          from={from}
          to={to}
          height={isPhone ? 330 : 460}
          marks={all}
        />
      ) : readings ? (
        <div className="strips">
          {strips.map(strip => (
            <DaysRoll
              key={strip.from.getTime()}
              room={room}
              readings={readings}
              from={strip.from}
              to={strip.to}
              marks={all}
              isMonth={span === 'month'}
            />
          ))}
        </div>
      ) : (
        <Skeleton style={{ height: 498 }} />
      )}
      <div className="stories">
        {stories.map(({ title, text }) => (
          <Box key={title} m="0">
            <h2 className="story-title">{title}</h2>
            <p className="soft">{text}</p>
          </Box>
        ))}
      </div>
      {written.length > 0 && (
        <Sheet
          ref={writtenRef}
          tabIndex={-1}
          className="written"
          title="What you wrote"
          mt="4"
        >
          <Rows>
            {written.map(({ id, at, text }) => (
              <Row
                key={id}
                name={text}
                note={`${weekday(at)}, ${longDay(at)}, ${words.clock(at)}`}
              >
                <Button
                  aria-label={`Rub out: ${text}`}
                  onClick={() =>
                    handOn(
                      () => remove(id),
                      // The last one takes the whole list with it.
                      () => writtenRef.current ?? headRef.current
                    )
                  }
                >
                  Rub out
                </Button>
              </Row>
            ))}
          </Rows>
        </Sheet>
      )}
      {isWriting && (
        <WriteOnIt
          start={isNow ? now : new Date(to.getTime() - 12 * HOUR)}
          onClose={() => setIsWriting(false)}
        />
      )}
    </Page>
  );
}
