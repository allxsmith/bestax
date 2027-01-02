/**
 * The day on one strip: the sky, how many rooms were lit, and what happened.
 * Dragging it back shows the house as it was, and ahead, what the evening's
 * routines will leave. It's one Slider over a drawing.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  Icon,
  IconButton,
  Slider,
  usePrefersReducedMotion,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../blocks/lost-focus';
import { clock, hourOf, litRooms, useHome } from '../home';

const LAST = 24 * 60 - 1;
const WIDTH = 960;
const HEIGHT = 50;
/** The sky at the strip's level, through a day. */
const SKY = [
  [0, 'night'],
  [5.5, 'night'],
  [7.1, 'dawn'],
  [9, 'day'],
  [15.5, 'day'],
  [17.6, 'gold'],
  [18.7, 'dusk'],
  [19.6, 'evening'],
  [24, 'night'],
] as const;

const hourName = (hour: number) =>
  hour === 0
    ? 'Midnight'
    : hour === 12
      ? 'Noon'
      : `${hour % 12} ${hour < 12 ? 'AM' : 'PM'}`;

export function DayStrip({
  hour,
  onHour,
}: {
  /** The hour shown, or null for now. */
  hour: number | null;
  onHour: (hour: number | null) => void;
}) {
  const { now: nowAt, today, plan, houseAt } = useHome();
  const now = hourOf(nowAt);
  const shown = hour ?? now;
  const [isPlaying, setIsPlaying] = useState(false);
  const isStill = usePrefersReducedMotion();
  const playRef = useRef<HTMLButtonElement>(null);
  const isBack = hour !== null && hour < now;
  const isAhead = hour !== null && hour > now;

  useEffect(() => {
    if (!isPlaying) return;
    // An hour every half second, or an hour at a time for less motion.
    const [step, pause] = isStill ? [1, 1000] : [1 / 6, 1000 / 12];
    const timer = setTimeout(() => {
      const next = shown + step;
      if (next >= 24) {
        setIsPlaying(false);
        onHour(null);
      } else onHour(next);
    }, pause);
    return () => clearTimeout(timer);
  }, [isPlaying, isStill, shown, onHour]);

  const light = useMemo(() => {
    const lit = Array.from(
      { length: 97 },
      (_, at) => litRooms(houseAt(Math.min(at / 4, LAST / 60))).length
    );
    const steps = lit.map((count, at) => {
      const x = (at / 96) * WIDTH;
      return `L${x} ${HEIGHT - (lit[at - 1] ?? 0) * 5}L${x} ${HEIGHT - count * 5}`;
    });
    return `M0 ${HEIGHT}${steps.join('')}L${WIDTH} ${HEIGHT}Z`;
  }, [houseAt]);

  return (
    <Box className="day-strip" mb="0">
      <div className="day-head">
        <IconButton
          ref={playRef}
          className="play"
          isRounded
          icon={<Icon name={isPlaying ? 'pause' : 'play'} />}
          aria-label={isPlaying ? 'Stop the day' : 'Play the day'}
          onClick={() => {
            if (!isPlaying && hour === null) onHour(0);
            setIsPlaying(!isPlaying);
          }}
        />
        <div className="day-words">
          <h2 className="day-title">
            {isAhead
              ? `${clock(shown)}, as planned`
              : isBack
                ? `${clock(shown)}, as it was`
                : 'Today, hour by hour'}
          </h2>
          <p className="quiet">
            <span className="is-wide">
              Drag back to see what happened, or ahead to see what tonight’s
              routines will do
            </span>
            <span className="is-narrow">
              Drag back to see it, ahead to try it
            </span>
          </p>
        </div>
        {hour !== null && (
          <Button
            onClick={() => {
              setIsPlaying(false);
              onHour(null);
              requestAnimationFrame(() => focusIfLost(playRef.current));
            }}
          >
            Back to now
          </Button>
        )}
      </div>
      <div className="day-plot">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="day-sky">
              {SKY.map(([at, name]) => (
                <stop key={at} offset={at / 24} className={`sky-${name}`} />
              ))}
            </linearGradient>
            <pattern
              id="day-plan"
              width="7"
              height="7"
              patternTransform="rotate(45)"
              patternUnits="userSpaceOnUse"
            >
              <rect width="2" height="7" className="day-hatch" />
            </pattern>
          </defs>
          <rect width={WIDTH} height={HEIGHT} fill="url(#day-sky)" />
          <path d={light} className="day-light" />
          <rect
            x={(now / 24) * WIDTH}
            width={WIDTH - (now / 24) * WIDTH}
            height={HEIGHT}
            fill="url(#day-plan)"
          />
        </svg>
        {today
          .filter(one => one.title)
          .map(({ id, at }) => (
            <span
              key={id}
              className="day-dot"
              style={{ left: `${(hourOf(at) / 24) * 100}%` }}
            />
          ))}
        {plan.map(({ id, at }) => (
          <span
            key={id}
            className="day-dot is-planned"
            style={{ left: `${(hourOf(at) / 24) * 100}%` }}
          />
        ))}
        <Slider
          ariaLabel="The house through today"
          min={0}
          max={LAST}
          step={1}
          value={Math.round(shown * 60)}
          getAriaValueText={minutes => {
            const at = minutes / 60;
            return `${clock(at)}${Math.abs(at - now) < 0.02 ? ', now' : at < now ? ', as it was' : ', as planned'}`;
          }}
          onChange={minutes => {
            setIsPlaying(false);
            const at = minutes / 60;
            // Now is easy to let go on, from either side.
            onHour(Math.abs(at - now) < 0.06 ? null : at);
          }}
        />
        <div className="day-hours" aria-hidden="true">
          {[0, 3, 6, 9, 12, 15, 18, 21].map(at => (
            <span
              key={at}
              className={at % 6 ? 'is-wide' : undefined}
              style={{ left: `${(at / 24) * 100}%` }}
            >
              {hourName(at)}
            </span>
          ))}
        </div>
      </div>
    </Box>
  );
}
