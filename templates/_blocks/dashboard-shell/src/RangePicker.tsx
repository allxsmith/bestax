// The time range a dashboard shows: a step back, the range's own button,
// which opens the quick ranges and a range of the visitor's own, and a step
// on. From a tablet up the choices open in a Popover, and on a phone in a
// Modal.
import { useState } from 'react';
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

// A Field's `labelSize` sizes only a label beside its control, so these take
// their size from the text helper.
const SMALL_LABEL = { className: 'is-size-7' };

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
  const apply = () => {
    const found =
      fromTime === null || toTime === null
        ? 'Pick both days and both times.'
        : toTime <= fromTime
          ? 'The range has to end after it starts.'
          : toTime > Date.now()
            ? "The range can't end in the future."
            : null;
    setProblem(found);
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
          <DateRangeInput
            value={days}
            onChange={setDays}
            max={today}
            format={{ month: 'short', day: 'numeric', year: 'numeric' }}
            controlSize="small"
            size="small"
          />
        </Field>
        <Grid isFixed fixedCols={2} gap={2} mb="2">
          <Field label="From" labelProps={SMALL_LABEL}>
            <TimeInput
              value={start}
              onChange={setStart}
              controlSize="small"
              size="small"
            />
          </Field>
          <Field label="To" labelProps={SMALL_LABEL}>
            <TimeInput
              value={end}
              onChange={setEnd}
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
