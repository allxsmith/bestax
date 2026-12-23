// The time range a dashboard shows: a step back, the range's own button,
// which opens the quick ranges and a range of the visitor's own, and a step
// on. From a tablet up the choices open in a Popover, and on a phone in a
// Modal.
import { useRef, useState } from 'react';
import {
  Block,
  Button,
  DateRangeInput,
  Field,
  Flex,
  Grid,
  Icon,
  IconButton,
  Modal,
  Paragraph,
  Popover,
  Span,
  StatusRegion,
  TimeInput,
  Title,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import {
  QUICK_RANGES,
  formatMoment,
  formatShortWindow,
  formatSpan,
  useDashboard,
} from './state.tsx';
import { useWide } from './useWide.ts';

// The pickers hold a date in the browser's own time zone, and the dashboard
// writes its times in UTC. So a time goes to a picker as the local date that
// reads the same as its UTC one, and comes back the same way.
const toPicker = (time: number) => {
  const utc = new Date(time);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
};
// A time of day alone sits on a day whose clocks don't change anywhere, so no
// hour of it is missing.
const toClock = (time: number) => {
  const utc = new Date(time);
  return new Date(2000, 0, 1, utc.getUTCHours(), utc.getUTCMinutes());
};
const fromPicker = (day: Date, clock: Date) =>
  Date.UTC(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    clock.getHours(),
    clock.getMinutes()
  );

// The days are written like the rest of the dashboard's.
const DAY_FORMAT: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
};
const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');

// A day from what's typed: `Dec 5, 2026`, the way the field writes it,
// `12/05/2026` or `2026-12-05`. Null when it's none of them, or no such day.
const parseDay = (typed: string) => {
  const text = typed.trim().toLowerCase();
  const words = /^([a-z]{3})[a-z]*\.?\s*(\d{1,2}),?\s+(\d{4})$/.exec(text);
  const slashes = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  const dashes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  const [year, month, date] = words
    ? [Number(words[3]), MONTHS.indexOf(words[1]) + 1, Number(words[2])]
    : slashes
      ? [Number(slashes[3]), Number(slashes[1]), Number(slashes[2])]
      : (dashes?.slice(1).map(Number) ?? [0, 0, 0]);
  const day = new Date(year, month - 1, date);
  return month > 0 && day.getMonth() === month - 1 && day.getDate() === date
    ? day
    : null;
};

// A Field's `labelSize` sizes only a label beside its control, so these take
// their size from the text helper.
const SMALL_LABEL = { className: 'is-size-7' };

/** Why a typed day was refused, to say aloud. */
interface Said {
  id: string;
  end: 0 | 1;
  text: string;
}
const sayText = ({ text }: Said) => text;

function RangeForm({ onDone }: { onDone: () => void }) {
  const { from, to, quick, setWindow } = useDashboard();
  const wide = useWide('tablet');
  const [days, setDays] = useState<[Date | null, Date | null]>(() => [
    toPicker(from.getTime()),
    toPicker(to.getTime()),
  ]);
  const [start, setStart] = useState<Date | null>(() =>
    toClock(from.getTime())
  );
  const [end, setEnd] = useState<Date | null>(() => toClock(to.getTime()));
  // Today where the dashboard writes its times, which can be a day off the
  // browser's.
  const [today] = useState(() => toPicker(Date.now()));
  const [first, last] = days;
  const fromTime = first && start ? fromPicker(first, start) : null;
  const toTime = last && end ? fromPicker(last, end) : null;
  // What's wrong with the range, worked out when Apply is pressed, since
  // "in the future" depends on the time of the press.
  const [problem, setProblem] = useState<string | null>(null);
  const [presses, setPresses] = useState(0);
  // What was typed for each day, when the field can't take it: it puts back the
  // day it had, so the line under it says why, and Apply stops while either end
  // has one. An end's goes when that end is left with a day that reads, or takes
  // one, typed or picked, even the day it had. Nothing else clears it, such as
  // the other end, or the calendar closed with nothing picked.
  const [refused, setRefused] = useState<[string?, string?]>([]);
  // Each said once, soon after the end is left, unless it goes before then or an
  // alert gives it first.
  const [said, setSaid] = useState<Said[]>([]);
  const linesRef = useRef(0);
  const settle = (end: 0 | 1, why?: string) => {
    setRefused(([a, b]) => (end === 0 ? [why, b] : [a, why]));
    const id = String(++linesRef.current);
    setSaid(now => [
      ...now.filter(line => line.end !== end),
      ...(why ? [{ id, end, text: why }] : []),
    ]);
  };
  const wrong = refused[0] ?? refused[1];
  const readDay = (end: 0 | 1, text: string) => {
    const typed = text.trim();
    const day = parseDay(typed);
    settle(
      end,
      typed && !day
        ? `“${typed}” isn't a day`
        : day && day > today
          ? `${typed} hasn't come yet`
          : day && end === 1 && first && day < first
            ? `${typed} comes before the start`
            : undefined
    );
  };
  const apply = () => {
    const found = wrong
      ? `${wrong}. Type that day again, then apply.`
      : fromTime === null || toTime === null
        ? 'Pick both days and both times.'
        : toTime <= fromTime
          ? 'The range has to end after it starts.'
          : toTime > Date.now()
            ? "The range can't end in the future."
            : null;
    setProblem(found);
    // The alert gives this one, and not the other end's.
    setSaid(now => now.filter(({ end }) => end !== (refused[0] ? 0 : 1)));
    setPresses(count => count + 1);
    if (found || fromTime === null || toTime === null) return;
    setWindow({
      minutes: Math.round((toTime - fromTime) / 60000),
      end: toTime,
    });
    onDone();
  };

  return (
    <Flex flexDirection={wide ? 'row' : 'column'} gap="5">
      <Block mb="0" flexShrink="0">
        <Title as="h3" textSize="7" textColor="grey" mb="2">
          Quick ranges
        </Title>
        <Flex
          flexDirection={wide ? 'column' : 'row'}
          flexWrap={wide ? undefined : 'wrap'}
          gap="2"
        >
          {QUICK_RANGES.map(range => {
            const on = quick?.id === range.id;
            return (
              <Button
                key={range.id}
                size="small"
                color={on ? 'link' : undefined}
                isLight={on}
                aria-pressed={on}
                onClick={() => {
                  setWindow({ minutes: range.minutes });
                  onDone();
                }}
              >
                {range.label}
              </Button>
            );
          })}
        </Flex>
      </Block>
      <Block mb="0" flexGrow="1">
        <Title as="h3" textSize="7" textColor="grey" mb="2">
          A range of your own
        </Title>
        {/* The picker sits inside the bar's own Field, which would take the
            pickers' labels, so each gets a Field of its own. */}
        <Field label="Days" labelProps={SMALL_LABEL}>
          {/* The calendar opens from its button, since one that opened with
              the field would take the focus from anyone typing. A phone gets
              the same fields: its own write the day and time another way. */}
          <Block
            mb="0"
            // Each day is read as its own input is left. The range's `onBlur`
            // waits until both are, and the first has gone back by then.
            onBlur={({ target, currentTarget }) => {
              // The start comes first, and the calendar's button isn't one.
              if (target instanceof HTMLInputElement)
                readDay(
                  target === currentTarget.querySelector('input') ? 0 : 1,
                  target.value
                );
            }}
          >
            <DateRangeInput
              value={days}
              onChange={next => {
                setDays(next);
                // An end this left alone is the same Date, and a day picked
                // again is a new one.
                for (const end of [0, 1] as const)
                  if (next[end] !== days[end]) settle(end);
              }}
              max={today}
              format={DAY_FORMAT}
              locale="en-US"
              parse={parseDay}
              openOnFocus={false}
              mobileNative={false}
              iconLeftName=""
              triggerIconName="calendar-day"
              // Always a line here, so one that comes as the field is left
              // doesn't move the button being pressed.
              message={wrong ?? 'Like Dec 5, 2026 or 12/05/2026'}
              messageColor={wrong ? 'danger' : undefined}
              aria-invalid={wrong ? true : undefined}
              controlSize="small"
              size="small"
            />
            {/* The focus has left by the time the line turns up. */}
            <StatusRegion items={said} describe={sayText} />
          </Block>
        </Field>
        <Grid isFixed fixedCols={2} gap={2} mb="2">
          <Field label="From" labelProps={SMALL_LABEL}>
            <TimeInput
              value={start}
              onChange={setStart}
              mobileNative={false}
              iconLeftName=""
              controlSize="small"
              size="small"
            />
          </Field>
          <Field label="To" labelProps={SMALL_LABEL}>
            <TimeInput
              value={end}
              onChange={setEnd}
              mobileNative={false}
              iconLeftName=""
              controlSize="small"
              size="small"
            />
          </Field>
        </Grid>
        <Paragraph textSize="7" textColor="grey" mb="3">
          Times are in UTC.
        </Paragraph>
        {problem && (
          // A new alert each time, since a screen reader says nothing of one
          // that hasn't changed.
          <Paragraph
            key={presses}
            textSize="7"
            textColor="danger"
            colorShade="on-scheme"
            mb="3"
            role="alert"
          >
            {problem}
          </Paragraph>
        )}
        <Flex justifyContent="flex-end" gap="2">
          <Button size="small" color="text" onClick={onDone}>
            Cancel
          </Button>
          <Button size="small" color="primary" onClick={apply}>
            Apply the range
          </Button>
        </Flex>
      </Block>
    </Flex>
  );
}

/** The range's control in the dashboard's bar. */
export function RangePicker() {
  const { window: shown, from, to, quick, setWindow } = useDashboard();
  const wide = useWide('tablet');
  const [open, setOpen] = useState(false);
  const label =
    quick?.label ??
    (shown.end === undefined
      ? `Last ${formatSpan(shown.minutes)}`
      : `${formatMoment(from)} – ${formatMoment(to)}`);
  // A range of the visitor's own is too long for a phone, where the button
  // shows it short and keeps the whole of it as its name.
  const short =
    !wide && !quick && shown.end !== undefined
      ? formatShortWindow(from, to)
      : undefined;
  const step = (by: -1 | 1) => {
    const end = to.getTime() + by * shown.minutes * 60000;
    // A step on that reaches now is the live window again.
    setWindow(
      end >= Date.now() - 60000
        ? { minutes: shown.minutes }
        : { minutes: shown.minutes, end }
    );
  };
  const trigger = (
    <Button
      aria-haspopup="dialog"
      aria-label={short && label}
      onClick={wide ? undefined : () => setOpen(true)}
    >
      <Icon name="clock" textColor="grey" />
      <Span>{short ?? label}</Span>
      <Icon name="chevron-down" size="small" textColor="link" />
    </Button>
  );
  return (
    <Field
      hasAddons
      mb="0"
      role="group"
      aria-label="Time range"
      className="dashboard-range-picker"
    >
      <Field.Control>
        <IconButton
          icon="chevron-left"
          aria-label="Step back one range"
          onClick={() => step(-1)}
        />
      </Field.Control>
      <Field.Control>
        {wide ? (
          <Popover
            trigger={trigger}
            open={open}
            onOpenChange={setOpen}
            position="bottom-right"
            ariaLabel="Time range"
            contentClassName="dashboard-range"
          >
            <Popover.Body>
              {open && <RangeForm onDone={() => setOpen(false)} />}
            </Popover.Body>
          </Popover>
        ) : (
          trigger
        )}
      </Field.Control>
      <Field.Control>
        <IconButton
          icon="chevron-right"
          aria-label="Step on one range"
          disabled={shown.end === undefined}
          onClick={() => step(1)}
        />
      </Field.Control>
      {!wide && (
        <Modal
          active={open}
          onClose={() => setOpen(false)}
          type="card"
          modalCardTitle="Time range"
          ariaCloseLabel="Close the time range"
        >
          {open && <RangeForm onDone={() => setOpen(false)} />}
        </Modal>
      )}
    </Field>
  );
}
