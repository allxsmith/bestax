import type { CSSProperties } from 'react';
import { TimeGrid } from '@allxsmith/bestax-bulma';
import { dateAt, slotOf } from '../data/dates';
import type { Slot } from '../data/store';
import { takenLine } from './Parts';

/**
 * One person's times on one day, on bestax's TimeGrid. A taken time keeps
 * its place, disabled, and the line under the grid names every taken one.
 */
export function Times({
  label,
  day,
  list,
  slots,
  at,
  onPick,
  narrow,
  before,
}: {
  label: string;
  day: string;
  list: Slot[];
  /** How many half hours the visit takes, for the line under the grid. */
  slots: number;
  /** The picked time, or null while it's somewhere else. */
  at: number | null;
  onPick: (at: number) => void;
  /** Three to a row from a tablet up, for a side panel. */
  narrow?: boolean;
  /** What the line under the grid says first. */
  before?: string;
}) {
  const open = new Map(list.map(slot => [slot.at, slot.open]));
  const line = takenLine(list, slots);
  return (
    <TimeGrid
      aria-label={label}
      hourFormat="12"
      format={{ hour: 'numeric', minute: '2-digit', hour12: true }}
      data={list.map(slot => dateAt(day, slot.at))}
      value={at === null ? null : dateAt(day, at)}
      onChange={picked => picked && onPick(slotOf(picked))}
      unselectableTimes={slot => !open.get(slotOf(slot))}
      columnsTablet={narrow ? 3 : 4}
      columnsDesktop={narrow ? 3 : 5}
      columnsWidescreen={narrow ? 3 : 6}
      style={{ '--bulma-time-grid-slot-min-width': '4.75rem' } as CSSProperties}
      message={before ? `${before} ${line}` : line}
    />
  );
}
