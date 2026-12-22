/**
 * The time left until a moment, as a row of tiles: days, hours and minutes,
 * and seconds when asked. A conference's "Doors open in", a waitlist's next
 * wave, a status page's "Back in about". Once the moment passes it shows
 * what `reached` gives in the tiles' place.
 *
 * The row is a timer to assistive tech, named by a sentence of the time left
 * that changes once a minute at most, so a screen reader is never read every
 * second. A visitor who asked for reduced motion gets no seconds tile, and
 * the rest change once a minute.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Block,
  Box,
  Flex,
  Span,
  usePrefersReducedMotion,
} from '@allxsmith/bestax-bulma';
import './countdown.css';

export type CountdownUnit = 'days' | 'hours' | 'minutes' | 'seconds';

/** Every unit, largest first, with its length in milliseconds. */
const UNITS: readonly [CountdownUnit, number][] = [
  ['days', 86_400_000],
  ['hours', 3_600_000],
  ['minutes', 60_000],
  ['seconds', 1_000],
];

const MS = Object.fromEntries(UNITS) as Record<CountdownUnit, number>;

/** What the timer's name calls one of a unit, and more than one. */
const WORDS: Record<CountdownUnit, [string, string]> = {
  days: ['day', 'days'],
  hours: ['hour', 'hours'],
  minutes: ['minute', 'minutes'],
  seconds: ['second', 'seconds'],
};

export interface CountdownProps {
  /** The moment counted down to, as a `Date` or a string `Date` reads. */
  to: Date | string;
  /**
   * The tiles to show. The largest holds whatever the others don't, so
   * hours without days can read 36. Defaults to days, hours and minutes.
   */
  units?: CountdownUnit[];
  /** The word under each figure, where "min" should replace "minutes". */
  labels?: Partial<Record<CountdownUnit, string>>;
  /** Writes the words under the figures in capitals. `false` leaves them as given. */
  caps?: boolean;
  /**
   * `large` for a hero's figures, at Bulma's size 2 where the tiles have the
   * room. At either size the figures shrink to fit a narrow tile.
   */
  size?: 'normal' | 'large';
  /**
   * How a tile is drawn: `muted` on a soft fill, `raised` with a box's
   * shadow, or `flat` with a weak border.
   */
  tiles?: 'muted' | 'raised' | 'flat';
  /** Sets the figures in Bulma's code family. */
  mono?: boolean;
  /** A heading over the tiles, such as "Doors open in". */
  label?: ReactNode;
  /** Wraps the label and the tiles in a `Box`. */
  boxed?: boolean;
  /**
   * Finishes the sentence assistive tech hears, after the time: "until
   * wave 3 opens". Defaults to "left".
   */
  until?: string;
  /** Shown in the tiles' place once `to` has passed. Without it they stay at zero. */
  reached?: ReactNode;
  /** Called once when the time runs out, or at once for a `to` already past. */
  onReached?: () => void;
  /** The clock, in milliseconds. A fixed one holds the tiles still for a test or a screenshot. */
  now?: () => number;
}

/** A moment a demo can count down to, so many days, hours and minutes from now. */
export function fromToday({
  days = 0,
  hours = 0,
  minutes = 0,
}: {
  days?: number;
  hours?: number;
  minutes?: number;
}): Date {
  return new Date(
    Date.now() + days * MS.days + hours * MS.hours + minutes * MS.minutes
  );
}

/**
 * The time left split over the units shown, largest first. The smallest
 * rounds up, so a countdown reads zero only once its time is up.
 */
function split(left: number, units: CountdownUnit[]) {
  const shown = UNITS.filter(([unit]) => units.includes(unit));
  const smallest = shown[shown.length - 1][1];
  let rest = Math.ceil(left / smallest) * smallest;
  return shown.map(([unit, ms]) => {
    const value = Math.floor(rest / ms);
    rest -= value * ms;
    return { unit, value };
  });
}

/** "183 days, 9 hours and 42 minutes", never finer than a minute. */
function sentence(left: number, units: CountdownUnit[]) {
  if (left <= 0) return 'no time';
  const coarse = units.filter(unit => unit !== 'seconds');
  const parts = split(left, coarse.length > 0 ? coarse : ['minutes'])
    .filter(part => part.value > 0)
    .map(part => `${part.value} ${WORDS[part.unit][part.value === 1 ? 0 : 1]}`);
  if (parts.length < 2) return parts[0];
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

const DEFAULT_UNITS: CountdownUnit[] = ['days', 'hours', 'minutes'];

export function Countdown({
  to,
  units = DEFAULT_UNITS,
  labels,
  caps = true,
  size = 'normal',
  tiles = 'muted',
  mono = false,
  label,
  boxed = false,
  until = 'left',
  reached,
  onReached,
  now = Date.now,
}: CountdownProps) {
  // A `to` that is no date counts as one long past: no time left.
  const moment = new Date(to).getTime();
  const target = Number.isNaN(moment) ? 0 : moment;
  const reduceMotion = usePrefersReducedMotion();
  const asked = units.length > 0 ? units : DEFAULT_UNITS;
  // Without seconds there is nothing that moves every second. A countdown
  // of seconds alone shows minutes in their place.
  const still = asked.filter(unit => unit !== 'seconds');
  const shown = !reduceMotion
    ? asked
    : still.length > 0
      ? still
      : (['minutes'] as CountdownUnit[]);
  const step = shown.includes('seconds') ? MS.seconds : MS.minutes;

  const [time, setTime] = useState(now);
  // A new target starts over from the clock's time.
  const [counted, setCounted] = useState(target);
  if (counted !== target) {
    setCounted(target);
    setTime(now());
  }
  const left = Math.max(0, target - time);
  const done = left <= 0;

  // The newest clock and callback, so a caller may pass either inline
  // without starting the timer over on every render.
  const nowRef = useRef(now);
  const onReachedRef = useRef(onReached);
  useEffect(() => {
    nowRef.current = now;
    onReachedRef.current = onReached;
  });

  // One timeout per change of the smallest tile, set for the moment it
  // turns over, so a tab that slept catches up on its first tick.
  // Each tick sets the next, whether or not the clock moved: a timer that
  // fires a moment early reads the time it already had, and a countdown
  // waiting on a change of time alone would stop there. It waits a second
  // before it reads again, so a clock that stands still, whose next change is
  // always the same few milliseconds off, isn't read over and over.
  const [tick, setTick] = useState(0);
  const repeatedRef = useRef(false);
  useEffect(() => {
    if (done) return undefined;
    const wait = repeatedRef.current ? MS.seconds : left % step || step;
    const timer = setTimeout(() => {
      const read = nowRef.current();
      repeatedRef.current = read === time;
      setTime(read);
      setTick(count => count + 1);
    }, wait);
    return () => clearTimeout(timer);
  }, [done, left, step, tick, time]);

  const calledForRef = useRef<number | null>(null);
  useEffect(() => {
    if (!done || calledForRef.current === target) return;
    calledForRef.current = target;
    onReachedRef.current?.();
  }, [done, target]);

  const body =
    done && reached !== undefined ? (
      reached
    ) : (
      <Flex
        role="timer"
        aria-label={`${sentence(left, shown)} ${until}`}
        gap="1"
        textAlign="centered"
      >
        {split(left, shown).map(({ unit, value }) => (
          <Block
            key={unit}
            aria-hidden="true"
            className={`countdown-tile is-${tiles}`}
            mb="0"
            px="2"
            py="3"
            radius="normal"
          >
            <Span
              className={`countdown-figure is-${size}`}
              display="block"
              textWeight="bold"
              fontFamily={mono ? 'code' : undefined}
            >
              {String(value).padStart(2, '0')}
            </Span>
            <Span
              display="block"
              textSize="7"
              textColor="grey"
              textTransform={caps ? 'uppercase' : undefined}
              mt="1"
              className={caps ? 'countdown-unit is-caps' : 'countdown-unit'}
            >
              {labels?.[unit] ?? unit}
            </Span>
          </Block>
        ))}
      </Flex>
    );

  const content = (
    <>
      {label !== undefined && (
        <Block className="countdown-label" mb="3" textWeight="semibold">
          {label}
        </Block>
      )}
      {body}
    </>
  );
  return boxed ? <Box p="4">{content}</Box> : content;
}
