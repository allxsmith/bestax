import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import { DataTable, Link, type DataTableColumn } from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import { isLate, type Stop } from '../data/day.ts';
import { signed, time } from '../data/format.ts';
import type { Van } from '../data/vans.ts';
import { Plate } from './Plate.tsx';
import { useWidth } from './useWidth.ts';

export interface VanStop extends Stop {
  van: Van;
}

/** What became of a stop, or what is expected to. */
export const outcomeOf = (stop: Stop) => {
  if (stop.failed) return stop.failed;
  if (stop.isDone) return isLate(stop) ? 'Made late' : 'Made';
  return isLate(stop) ? 'May miss' : 'On time';
};

const Outcome = ({ stop }: { stop: Stop }) => (
  <PaleTag
    color={stop.failed ? 'warning' : isLate(stop) ? 'danger' : undefined}
  >
    {outcomeOf(stop)}
  </PaleTag>
);

/** A van's plate and round, as a link to its page. */
export const VanLink = ({ van }: { van: Van }) => (
  <Link as={RouterLink} to={`/vans/${van.id.toLowerCase()}`}>
    <Plate id={van.id} />
    <span className="is-sr-only">{van.round}</span>
  </Link>
);

const from = (stop: Stop) =>
  stop.from && `From ${stop.from.van}, where it was stop ${stop.from.no}`;

/**
 * Stops with the hour each was promised. A phone has no room for a column of
 * addresses or outcomes, so each sits under its stop's hour and time there.
 */
export function StopTable({
  stops,
  caption,
  hasVans = false,
  empty,
  pageSize,
  page,
  onPageChange,
}: {
  stops: VanStop[];
  caption: string;
  /** Names each stop's van, in a list over several. */
  hasVans?: boolean;
  empty: ReactNode;
  pageSize?: number;
  page?: number;
  onPageChange?: (page: number) => void;
}) {
  const isPhone = useWidth() === 'phone';
  const done = stops.filter(stop => stop.isDone).length;
  const timeHeader =
    stops.length === 0 || (done > 0 && done < stops.length)
      ? 'Time'
      : done > 0
        ? 'Reached'
        : 'Expected';
  const place = (stop: VanStop) =>
    hasVans ? `${stop.address}, ${stop.van.round}` : stop.address;
  const under = (...lines: (string | undefined)[]) =>
    lines.map(
      line =>
        line && (
          <span key={line} className="under is-quiet">
            {line}
          </span>
        )
    );
  const columns: (DataTableColumn<VanStop> | false)[] = [
    hasVans && {
      id: 'van',
      header: 'Van',
      accessor: stop => stop.van.id,
      cell: stop => <VanLink van={stop.van} />,
    },
    { id: 'no', header: 'Stop', isRowHeader: true },
    !isPhone && {
      id: 'address',
      header: 'Address',
      cell: stop => (
        <>
          {place(stop)}
          {under(from(stop))}
        </>
      ),
    },
    {
      id: 'opens',
      header: 'Promised',
      cell: stop => (
        <>
          <span className="is-whole">
            {time(stop.opens)} to {time(stop.closes)}
          </span>
          {isPhone && under(place(stop), from(stop))}
        </>
      ),
    },
    !isPhone && {
      id: 'plan',
      header: 'Planned',
      format: (_, stop) => time(stop.plan),
    },
    {
      id: 'at',
      header: timeHeader,
      format: (_, stop) => time(stop.at),
      cell: stop =>
        isPhone ? (
          <>
            {time(stop.at)}
            <span className="under">
              <Outcome stop={stop} />
            </span>
          </>
        ) : (
          time(stop.at)
        ),
    },
    !isPhone && {
      id: 'behind',
      header: 'Behind',
      align: 'right',
      accessor: stop => stop.at - stop.plan,
      format: (_, stop) => signed(stop.at - stop.plan),
    },
    !isPhone && {
      id: 'outcome',
      header: 'Status',
      accessor: outcomeOf,
      cell: stop => <Outcome stop={stop} />,
    },
  ];
  return (
    <DataTable
      className="stops"
      caption={<span className="is-sr-only">{caption}</span>}
      columns={columns.filter(column => column !== false)}
      data={stops}
      getRowId={stop => `${stop.van.id} ${stop.no}`}
      isFullwidth
      empty={empty}
      pageSize={pageSize}
      page={page}
      onPageChange={onPageChange}
    />
  );
}
