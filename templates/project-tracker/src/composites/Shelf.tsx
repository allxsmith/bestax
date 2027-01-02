import { useState } from 'react';
import type { Shelf as Span, Thing } from '../board';
import { useWidth } from '../hooks';
import {
  daysIn,
  didOf,
  dueWords,
  isLate,
  layShelf,
  needsFirst,
} from '../reading';
import { useWork } from '../work';
import { capital, many } from '../write';
import { Bookend, Stool } from './art';
import { BookPopover, Flat, heightOf, LIFT, Spine } from './Book';

/** How much of the work in hand is done, in words. */
function partDone(things: Thing[]) {
  const part =
    things.reduce((total, thing) => total + didOf(thing), 0) / daysIn(things);
  if (part < 0.1) return 'barely begun';
  if (part < 0.25) return 'just begun';
  if (part < 0.4) return 'a third done';
  if (part <= 0.6) return 'half done';
  return part < 0.9 ? 'most of it done' : 'nearly done';
}

/**
 * A shelf of work. A book is as wide as its days, the bookend stands where the
 * team's days run out, and what doesn't fit is stacked on a stool. Cords tie a
 * book to what it waits for, and a late one is pulled up under a flag.
 */
export function Shelf({
  shelf,
  isPlanned = false,
}: {
  shelf: Span;
  /** For one that's still being planned: shorter, with nothing on the plank. */
  isPlanned?: boolean;
}) {
  const { board } = useWork();
  const [ref, width] = useWidth<HTMLDivElement>(1296);
  const [open, setOpen] = useState<number>();
  const { on, off, room, over, free } = layShelf(board, shelf);
  // The stool and its gap stay clear, so nothing moves once the work fits.
  const unit = isPlanned
    ? Math.min(30, (width - (off.length ? 280 : 44)) / room)
    : Math.min(24.2, (width - 280) / room);
  const tall = isPlanned ? 322 : 430;
  const high = (thing: Thing) =>
    isPlanned ? heightOf(thing, 226, 14) : heightOf(thing);

  const places = new Map<number, { x: number; top: number }>();
  let at = 0;
  for (const thing of on) {
    const wide = thing.days * unit;
    places.set(thing.n, {
      x: at + wide / 2,
      top:
        tall -
        high(thing) -
        (open === thing.n ? LIFT.open : isLate(board, thing) ? LIFT.late : 0),
    });
    at += wide;
  }
  const cords = on.flatMap(thing =>
    needsFirst(board, thing).flatMap(other => {
      const from = places.get(other.n);
      const to = places.get(thing.n);
      return from && to ? [{ id: `${other.n}-${thing.n}`, from, to }] : [];
    })
  );
  const stages = [
    ['Done', on.filter(({ stage }) => stage === 'done')],
    [
      'In hand',
      on.filter(({ stage }) => stage === 'doing' || stage === 'check'),
    ],
    ['Not started', on.filter(({ stage }) => stage === 'todo')],
  ] as const;
  let start = 0;
  const offUnit = Math.min(
    unit,
    (isPlanned ? 170 : 300) / Math.max(1, daysIn(off))
  );

  // A stack that would stand over the page's head scrolls instead.
  const offHigh = off.reduce(
    (total, { days }) => total + Math.max(days * offUnit, 26),
    0
  );
  const offMost = isPlanned ? 220 : 340;

  return (
    <div
      ref={ref}
      className="shelf"
      style={{ height: tall + (isPlanned ? 42 : 72) }}
    >
      <svg className="shelf-cords" width={width} height={tall}>
        {cords.map(({ id, from, to }) => {
          const end = to.top + 21;
          const peak =
            Math.min(from.top, end) -
            34 -
            Math.min(Math.abs(to.x - from.x) * 0.13, 62);
          return (
            <g key={id}>
              <path
                d={`M${from.x} ${from.top + 2}C${from.x} ${peak} ${to.x} ${peak} ${to.x} ${end}`}
              />
              <circle cx={from.x} cy={from.top + 2} r={4.5} />
            </g>
          );
        })}
      </svg>
      <ol
        className="shelf-books"
        aria-label={`On the ${shelf.name.toLowerCase()}`}
      >
        {on.map(thing => (
          <li key={thing.n}>
            {isLate(board, thing) ? (
              <span
                className="shelf-flag"
                style={{
                  left: places.get(thing.n)!.x,
                  top: places.get(thing.n)!.top - 92,
                }}
                aria-hidden="true"
              >
                {capital(dueWords(board, thing))}
              </span>
            ) : null}
            <BookPopover
              thing={thing}
              onOpenChange={isOpen =>
                setOpen(was =>
                  isOpen ? thing.n : was === thing.n ? undefined : was
                )
              }
            >
              <Spine
                thing={thing}
                unit={unit}
                height={high(thing)}
                isOpen={open === thing.n}
              />
            </BookPopover>
          </li>
        ))}
      </ol>
      {free > 0 && !off.length ? (
        <span
          className="shelf-room"
          style={{ left: at + 4, width: free * unit - 8 }}
        >
          {free * unit > 110 ? `Room for ${many(free, 'day')}` : free}
        </span>
      ) : null}
      <span className="shelf-end" style={{ left: room * unit }}>
        <Bookend height={isPlanned ? 290 : 316} />
      </span>
      <div className="shelf-plank" style={{ width: room * unit + 40 }}>
        {stages.map(([name, things], index) => {
          const days = daysIn(things);
          const left = start;
          start += days * unit;
          // A note under too few books would run into the next one.
          return !isPlanned &&
            days > 0 &&
            (index === 2 || days * unit > 120) ? (
            <span key={name} className="shelf-note" style={{ left: left + 10 }}>
              <strong>{name}</strong> {many(days, 'day')}
              {index === 1 ? `, ${partDone(things)}` : ''}
            </span>
          ) : null;
        })}
        {isPlanned ? null : (
          <span className="shelf-note is-full">
            {many(room, 'day')} is full
          </span>
        )}
      </div>
      {off.length ? (
        <div className="shelf-off">
          <strong className="shelf-over">
            {many(over, 'day')} {over === 1 ? 'doesn’t' : 'don’t'} fit
          </strong>
          <ol
            aria-label="What doesn’t fit"
            className={offHigh > offMost ? 'is-crowded' : undefined}
            style={offHigh > offMost ? { maxHeight: offMost } : undefined}
          >
            {off.map((thing, index) => (
              <li
                key={thing.n}
                style={{ width: 196 - (off.length - 1 - index) * 3 }}
              >
                <BookPopover thing={thing}>
                  <Flat thing={thing} unit={offUnit} hasFace={false} />
                </BookPopover>
              </li>
            ))}
          </ol>
          <Stool width={190} />
        </div>
      ) : null}
    </div>
  );
}
