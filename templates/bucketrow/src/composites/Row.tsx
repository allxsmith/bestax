import type { CSSProperties } from 'react';
import { HoverCard } from '@allxsmith/bestax-bulma';
import { team } from '../blocks/skelderby-world';
import type { Reader } from '../incidents.ts';
import {
  clock,
  clockOf,
  KINDS,
  READERS,
  spanOf,
  toldTo,
  type HungIncident,
  type HungMoment,
} from '../telling.ts';
import { Bucket } from './Bucket.tsx';

/** How far apart the times under the row can be. It takes the first that isn't a crowd. */
const STEPS = [15, 30, 60, 120, 240, 720];
const MOST_TICKS = 8;

/** The least room between two buckets, as a share of the row, before they'd overlap. */
const ROOM = 0.046;

/** A time's place along the row, as the share of its length the stylesheet reads. */
const placed = (at: number) => ({ '--at': at }) as CSSProperties;

/** One moment on the row: its bucket, and a card that reads it out. */
function Hook({
  moment,
  reader,
  isPicked,
  onPick,
}: {
  moment: HungMoment;
  reader: Reader;
  isPicked: boolean;
  onPick?: () => void;
}) {
  const time = clockOf(moment);
  const what = `${KINDS[moment.kind]}, ${team(moment.team).name}`;
  const told = moment[reader];
  const words =
    told ?? `Left out of what ${READERS[reader].name.toLowerCase()} are told.`;
  const canPick = Boolean(told && onPick);
  return (
    <HoverCard
      openOnTap
      openDelay={120}
      contentClassName="moment-card"
      trigger={
        <button
          type="button"
          className={isPicked ? 'hook is-picked' : 'hook'}
          aria-pressed={canPick ? isPicked : undefined}
          aria-label={`${time}. ${what}. ${words}`}
          onClick={canPick ? onPick : undefined}
        >
          <Bucket kind={moment.kind} isEmpty={!told} />
        </button>
      }
    >
      <p>
        <b>{time}</b>
      </p>
      <p>{what}</p>
      <p className="moment-words">{words}</p>
    </HoverCard>
  );
}

/**
 * The incident on one rail. Each bucket hangs where its moment happened, so
 * the gap between two is the time between them. On a phone they hang in rows
 * of six, each with its time under it, as they do anywhere if two moments are
 * too close together for the one rail.
 */
export function Row({
  incident,
  reader,
  until,
  picked,
  onPick,
}: {
  incident: HungIncident;
  reader: Reader;
  /** The time to stop at, for the row as it stood then. */
  until?: number;
  /** The key of the moment that's picked. */
  picked?: string | null;
  onPick?: (key: string) => void;
}) {
  const { start, end } = spanOf(incident);
  const along = (minutes: number) => (minutes - start) / (end - start || 1);
  const moments = incident.moments.filter(
    ({ minutes }) => until === undefined || minutes <= until
  );
  const isRoomy = incident.moments.every(
    ({ minutes }, index, all) =>
      !index || along(minutes) - along(all[index - 1]!.minutes) >= ROOM
  );
  const step =
    STEPS.find(each => (end - start) / each <= MOST_TICKS) ?? STEPS.at(-1)!;
  const ticks: number[] = [];
  for (let tick = Math.ceil(start / step) * step; tick <= end; tick += step)
    ticks.push(tick);
  const label =
    until === undefined
      ? `${toldTo(incident, reader).length} of ${moments.length} moments, as told to ${READERS[reader].name.toLowerCase()}`
      : `${moments.length} moments up to ${clock(until)}`;
  return (
    <div className={isRoomy ? 'row is-roomy' : 'row'}>
      <ol className="row-rail" aria-label={label}>
        {moments.map(moment => (
          <li
            key={moment.key}
            className={along(moment.minutes) > 0.5 ? 'is-late' : undefined}
            style={placed(along(moment.minutes))}
          >
            <Hook
              moment={moment}
              reader={reader}
              isPicked={picked === moment.key && Boolean(moment[reader])}
              onPick={onPick && (() => onPick(moment.key))}
            />
            <span className="hook-time" aria-hidden="true">
              {clock(moment.minutes, false)}
            </span>
          </li>
        ))}
      </ol>
      {until !== undefined && (
        <p className="row-now" style={placed(along(until))}>
          Now, {clock(until)}
        </p>
      )}
      <div className="row-ticks" aria-hidden="true">
        {ticks.map(tick => (
          <span key={tick} style={placed(along(tick))}>
            {clock(tick, false)}
          </span>
        ))}
      </div>
    </div>
  );
}
