import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import { DataTable, Link, type DataTableColumn } from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import type { Clinician } from '../data/clinicians.ts';
import {
  NOW,
  stageOf,
  waitOf,
  type NoShow,
  type Stage,
  type Turn,
  type Visit,
} from '../data/day.ts';
import { time } from '../data/format.ts';
import { pageOf } from './links.ts';
import { useIsPhone } from './useIsPhone.ts';

/** A row of a list: a visit, or one nobody came for. */
export interface VisitRow extends NoShow {
  visit?: Visit;
}

/** A clinician's visits and no-shows, by their numbers. */
export const rowsOf = ({ visits, noShows }: Turn): VisitRow[] =>
  [
    ...visits.map(visit => ({
      no: visit.no,
      clinician: visit.clinician,
      booked: visit.booked,
      visit,
    })),
    ...noShows,
  ].sort((one, two) => one.no - two.no);

export const STAGES: Record<Stage | 'no-show', string> = {
  'to-come': 'To come',
  waiting: 'Waiting',
  'in-room': 'In a room',
  'seen-now': 'Being seen',
  done: 'Done',
  'no-show': 'Did not come',
};

export const stageOfRow = ({ visit }: VisitRow) =>
  visit ? stageOf(visit) : 'no-show';

const Status = ({ row }: { row: VisitRow }) => {
  const stage = stageOfRow(row);
  return (
    <PaleTag isRounded color={stage === 'waiting' ? 'warning' : undefined}>
      {STAGES[stage]}
    </PaleTag>
  );
};

export const ClinicianLink = ({ clinician }: { clinician: Clinician }) => (
  <Link as={RouterLink} to={pageOf(clinician)}>
    {clinician.short}
  </Link>
);

const asked = ({ visit }: VisitRow) =>
  visit?.asked !== undefined && (
    <span className="under is-quiet">Asked to come at {time(visit.asked)}</span>
  );

/** A time or a wait, and whether it has happened or is what to expect. */
const Known = ({ until, children }: { until: number; children: string }) =>
  until <= NOW ? children : <span className="is-quiet">About {children}</span>;

/**
 * Visits by their numbers, with nothing about the person. A phone has room
 * for when each is booked and starts, with who for and its status under them.
 */
export function VisitTable({
  rows,
  caption,
  hasClinicians = false,
  empty,
  pageSize,
  page,
  onPageChange,
}: {
  rows: VisitRow[];
  caption: string;
  /** Names who each visit is with, in a list over several. */
  hasClinicians?: boolean;
  empty: ReactNode;
  pageSize?: number;
  page?: number;
  onPageChange?: (page: number) => void;
}) {
  const isPhone = useIsPhone();
  const columns: (DataTableColumn<VisitRow> | false)[] = [
    { id: 'no', header: 'Visit', isRowHeader: true },
    {
      id: 'booked',
      header: 'Booked',
      cell: row => (
        <>
          {time(row.booked)}
          {isPhone && hasClinicians && (
            <span className="under">
              <ClinicianLink clinician={row.clinician} />
            </span>
          )}
          {asked(row)}
        </>
      ),
    },
    !isPhone &&
      hasClinicians && {
        id: 'clinician',
        header: 'Clinician',
        accessor: row => row.clinician.short,
        cell: row => <ClinicianLink clinician={row.clinician} />,
      },
    !isPhone && {
      id: 'arrives',
      header: 'Checked in',
      accessor: ({ visit }) => visit?.arrives,
      cell: ({ visit }) =>
        visit && visit.arrives <= NOW ? (
          time(visit.arrives)
        ) : (
          <span className="is-quiet">{visit ? 'Not yet' : 'No'}</span>
        ),
    },
    {
      id: 'starts',
      header: 'Starts',
      accessor: ({ visit }) => visit?.starts,
      cell: row => (
        <>
          {row.visit && (
            <Known until={row.visit.starts}>{time(row.visit.starts)}</Known>
          )}
          {isPhone && (
            <span className="under">
              <Status row={row} />
            </span>
          )}
        </>
      ),
    },
    !isPhone && {
      id: 'wait',
      header: 'Wait',
      accessor: ({ visit }) => visit && waitOf(visit),
      cell: ({ visit }) =>
        visit && <Known until={visit.roomed}>{`${waitOf(visit)} min`}</Known>,
    },
    !isPhone && {
      id: 'status',
      header: 'Status',
      accessor: row => STAGES[stageOfRow(row)],
      cell: row => <Status row={row} />,
    },
  ];
  return (
    <DataTable
      className="visits"
      caption={<span className="is-sr-only">{caption}</span>}
      columns={columns.filter(column => column !== false)}
      data={rows}
      getRowId={row => String(row.no)}
      isFullwidth
      empty={empty}
      pageSize={pageSize}
      page={page}
      onPageChange={onPageChange}
    />
  );
}
