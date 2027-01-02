/**
 * The week as a row of blocks to a day, as wide as they're long. A press picks
 * one, and its edge drags by the quarter hour. The editor beside it sets the
 * same hours for whoever can't drag, so the edges stay out of the tab order.
 */
import { useState, type PointerEvent } from 'react';
import { useHouse } from '../data/house';
import { useWords } from '../data/words';
import type { Week } from '../stat';
import { blocksOf, change, DAY_END, QUARTER, type Block } from '../stat/blocks';
import { minutesOf, weekdayOf, WEEKDAYS } from '../stat/time';

export interface Picked {
  day: number;
  /** A minute the block holds. */
  at: number;
}

interface Drag {
  day: number;
  block: Block;
  /** The moved edge, which is where the next block starts. */
  to: number;
  left: number;
  width: number;
}

/** The share of red in a block: none at 10° under the coolest it's kept, and most at the warmest. */
const shade = (target: number, low: number, high: number) =>
  `color-mix(in oklab, var(--thaw-red) ${Math.round(14 + ((target - low) / Math.max(1, high - low)) * 48)}%, var(--bulma-scheme-main))`;

export function WeekBlocks({
  week,
  picked,
  onPick,
  onDrag,
}: {
  week: Week;
  picked: Picked;
  onPick: (picked: Picked) => void;
  onDrag: (day: number, was: Block, next: Block) => void;
}) {
  const { now } = useHouse();
  const { clock, degrees, hour, hourFormat } = useWords();
  const [drag, setDrag] = useState<Drag | null>(null);
  const shown = drag
    ? week.map((day, at) =>
        at === drag.day
          ? change(day, drag.block, { ...drag.block, to: drag.to })
          : day
      )
    : week;
  const targets = week.flat().map(({ target }) => target);
  const low = Math.min(...targets);
  const high = Math.max(...targets);
  const today = weekdayOf(now);
  const share = (minutes: number) => `${(minutes / DAY_END) * 100}%`;

  const grab = (
    event: PointerEvent<HTMLSpanElement>,
    day: number,
    block: Block
  ) => {
    if (event.button) return;
    const row = event.currentTarget.parentElement!.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ day, block, to: block.to, left: row.left, width: row.width });
  };
  const pull = ({ clientX }: PointerEvent) => {
    if (!drag) return;
    const at = ((clientX - drag.left) / drag.width) * DAY_END;
    const next = week[drag.day].find(step => step.at > drag.block.to);
    setDrag({
      ...drag,
      // Neither block is dragged away to nothing.
      to: Math.min(
        (next?.at ?? DAY_END) - QUARTER,
        Math.max(drag.block.from + QUARTER, Math.round(at / QUARTER) * QUARTER)
      ),
    });
  };
  const drop = () => {
    if (drag && drag.to !== drag.block.to)
      onDrag(drag.day, drag.block, { ...drag.block, to: drag.to });
    setDrag(null);
  };

  return (
    <div className="week">
      <div className="week-hours figure" aria-hidden="true">
        {[0, 4, 8, 12, 16, 20, 24].map(at => (
          <span key={at} className={at % 8 ? 'is-between' : undefined}>
            {at === 12 && hourFormat === '12' ? 'Noon' : hour(at * 60)}
          </span>
        ))}
      </div>
      <ul role="list">
        {shown.map((steps, day) => (
          <li key={WEEKDAYS[day]}>
            <span className={day === today ? 'week-day is-today' : 'week-day'}>
              {WEEKDAYS[day].slice(0, 3)}
              <span>{WEEKDAYS[day].slice(3)}</span>
            </span>
            <div className="week-row">
              {blocksOf(steps).map(({ name, ...block }) => {
                const isPicked = day === picked.day && block.from === picked.at;
                return (
                  <button
                    key={block.from}
                    type="button"
                    className="week-block"
                    aria-label={`${WEEKDAYS[day]}, ${name}, ${degrees(block.target)}, ${clock(block.from)} to ${clock(block.to)}`}
                    aria-pressed={isPicked}
                    style={{
                      width: share(block.to - block.from),
                      background: shade(block.target, low, high),
                    }}
                    onClick={() => onPick({ day, at: block.from })}
                  >
                    <strong className="figure">{degrees(block.target)}</strong>
                    <span>{name}</span>
                  </button>
                );
              })}
              {blocksOf(week[day])
                .slice(0, -1)
                .map(({ from, to, target }) => {
                  const isHeld = drag?.day === day && drag.block.to === to;
                  return (
                    <span
                      key={to}
                      className={isHeld ? 'week-edge is-held' : 'week-edge'}
                      style={{ insetInlineStart: share(isHeld ? drag.to : to) }}
                      onPointerDown={event =>
                        grab(event, day, { from, to, target })
                      }
                      onPointerMove={pull}
                      onPointerUp={drop}
                      onPointerCancel={() => setDrag(null)}
                    >
                      {isHeld && (
                        <span className="week-time figure">
                          {clock(drag.to)}
                        </span>
                      )}
                    </span>
                  );
                })}
              {day === today && (
                <span
                  className="week-now"
                  style={{ insetInlineStart: share(minutesOf(now)) }}
                />
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
