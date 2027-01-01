import { useEffect, useRef, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import {
  Button,
  DataTable,
  EmptyState,
  Flex,
  Icon,
  SegmentedControl,
  Select,
  Title,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import { useClinic } from '../clinic.tsx';
import { Panel } from '../composites/Panel.tsx';
import { useIsPhone } from '../composites/useIsPhone.ts';
import { useTitle } from '../composites/useTitle.ts';
import {
  ClinicianLink,
  rowsOf,
  stageOfRow,
  STAGES,
  VisitTable,
} from '../composites/VisitTable.tsx';
import { CLINICIANS } from '../data/clinicians.ts';
import { count, time } from '../data/format.ts';
import { HOURS } from '../data/figures.ts';
import { AHEAD, noShowsIn, PERIODS, type PastNoShow } from '../data/history.ts';

const PAGE = 20;

interface Option {
  id: string;
  label: string;
}

const STAGE_OPTIONS: Option[] = Object.entries(STAGES).map(([id, label]) => ({
  id,
  label,
}));
const WHO_OPTIONS: Option[] = CLINICIANS.map(({ id, short }) => ({
  id,
  label: short,
}));
/** Each keeps the visits booked in its hour, and is named for all of it. */
const HOUR_OPTIONS: Option[] = HOURS.map(hour => ({
  id: hour.time,
  label: `${hour.time} to ${hour.time.slice(0, 2)}:59`,
}));
const AHEAD_OPTIONS: Option[] = AHEAD.map(ahead => ({
  id: ahead,
  label: ahead,
}));

/** A choice that narrows the list, or nothing. */
const Filter = ({
  label,
  every,
  value,
  options,
  onPick,
}: {
  label: string;
  every: string;
  value: string;
  options: Option[];
  onPick: (value: string) => void;
}) => (
  <Select
    label={label}
    value={value}
    onChange={event => onPick(event.target.value)}
  >
    <option value="">{every}</option>
    {options.map(option => (
      <option key={option.id} value={option.id}>
        {option.label}
      </option>
    ))}
  </Select>
);

/** Visits nobody came for, on the days before this one. */
function NoShowTable({
  rows,
  empty,
  page,
  onPageChange,
}: {
  rows: PastNoShow[];
  empty: ReactNode;
  page: number;
  onPageChange: (page: number) => void;
}) {
  const isPhone = useIsPhone();
  const columns: (DataTableColumn<PastNoShow> | false)[] = [
    {
      id: 'date',
      header: 'Day',
      isRowHeader: true,
      accessor: row => row.day,
      format: (_, row) => row.date,
    },
    { id: 'booked', header: 'Booked', format: (_, row) => time(row.booked) },
    {
      id: 'clinician',
      header: 'Clinician',
      accessor: row => row.clinician.short,
      cell: row => (
        <>
          <ClinicianLink clinician={row.clinician} />
          {isPhone && <span className="under is-quiet">{row.ahead}</span>}
        </>
      ),
    },
    !isPhone && { id: 'ahead', header: 'Booked ahead' },
  ];
  return (
    <DataTable
      className="visits"
      caption={<span className="is-sr-only">Visits nobody came for</span>}
      columns={columns.filter(column => column !== false)}
      data={rows}
      getRowId={row => row.id}
      isFullwidth
      empty={empty}
      pageSize={PAGE}
      page={page}
      onPageChange={onPageChange}
    />
  );
}

/**
 * Every visit, narrowed by what the address says, so a chart's bar opens the
 * visits it counts and the list can be shared: today's by clinician, status
 * and hour, or the no-shows of the last weeks by how far ahead they booked.
 */
export function Visits() {
  useTitle('Visits');
  const { day } = useClinic();
  const [search, setSearch] = useSearchParams();
  // An address typed by hand may name what isn't there, which narrows nothing.
  const read = (name: string, known: readonly { id: string }[]) => {
    const value = search.get(name) ?? '';
    return known.some(({ id }) => id === value) ? value : '';
  };
  const set = (changes: Record<string, string>) =>
    setSearch(
      now => {
        const next = new URLSearchParams(now);
        for (const [name, value] of Object.entries({ page: '', ...changes }))
          if (value) next.set(name, value);
          else next.delete(name);
        return next;
      },
      { preventScrollReset: true }
    );

  const when = PERIODS.find(({ id }) => id === search.get('when'));
  const who = read('who', WHO_OPTIONS);
  const status = read('status', STAGE_OPTIONS);
  const hour = read('hour', HOUR_OPTIONS);
  const ahead = read('ahead', AHEAD_OPTIONS);

  const isTheirs = (one: { clinician: { id: string } }) =>
    !who || one.clinician.id === who;
  const visits = day.turns
    .flatMap(rowsOf)
    .filter(
      row =>
        isTheirs(row) &&
        (!status || stageOfRow(row) === status) &&
        (!hour || time(row.booked).slice(0, 2) === hour.slice(0, 2))
    )
    .sort((one, two) => one.no - two.no);
  const noShows = when
    ? noShowsIn(when.id).filter(
        row => isTheirs(row) && (!ahead || row.ahead === ahead)
      )
    : [];
  const found = when ? noShows.length : visits.length;
  // The list may be shorter than when its address was kept.
  const page = Math.min(
    Math.max(1, Math.floor(Number(search.get('page'))) || 1),
    Math.max(1, Math.ceil(found / PAGE))
  );
  const onPageChange = (next: number) =>
    set({ page: next > 1 ? String(next) : '' });

  const isNarrow = Boolean(who || (when ? ahead : status || hour));
  // Pressing one of the buttons that widen the list takes it away or disables
  // it, and a disabled button keeps the focus for a moment before it drops it,
  // so the focus goes to the count once the list has changed.
  const isWideningRef = useRef(false);
  useEffect(() => {
    if (!isWideningRef.current) return;
    isWideningRef.current = false;
    document.getElementById('found')?.focus();
  }, [search]);
  const widen = (changes: Record<string, string>) => {
    isWideningRef.current = true;
    set(changes);
  };
  const clear = () => widen({ who: '', status: '', hour: '', ahead: '' });

  const clinician = CLINICIANS.find(({ id }) => id === who);
  const isBefore =
    !when && clinician && hour && hour < time(clinician.from) && !status;
  const empty = (
    <EmptyState
      size="medium"
      icon={<Icon name="magnifying-glass" />}
      title={
        isBefore
          ? `No visits before ${time(clinician.from)}`
          : 'No visit fits these filters'
      }
      titleAs="h3"
      description={
        isBefore
          ? `${clinician.short} starts at ${time(clinician.from)} today.`
          : 'Take one off to see more.'
      }
    >
      <EmptyState.Actions>
        {hour && !when && (
          <Button color="primary" isRounded onClick={() => widen({ hour: '' })}>
            Show the whole day
          </Button>
        )}
        <Button isRounded onClick={clear}>
          Clear filters
        </Button>
      </EmptyState.Actions>
    </EmptyState>
  );
  return (
    <>
      <Title as="h1" textSize="1" mb="5">
        Visits
      </Title>
      <SegmentedControl
        aria-label="When"
        color="primary"
        value={when?.id ?? 'today'}
        onChange={next =>
          set({
            when: next === 'today' ? '' : next,
            status: '',
            hour: '',
            ahead: next === 'today' ? '' : ahead,
          })
        }
        mb="4"
      >
        <SegmentedControl.Segment value="today">Today</SegmentedControl.Segment>
        {PERIODS.map(({ id, label }) => (
          <SegmentedControl.Segment key={id} value={id}>
            {label}
          </SegmentedControl.Segment>
        ))}
      </SegmentedControl>
      <Flex
        flexWrap="wrap"
        alignItems="flex-end"
        gap="3"
        mb="5"
        className="filters"
      >
        <Filter
          label="Clinician"
          every="Everyone"
          value={who}
          options={WHO_OPTIONS}
          onPick={value => set({ who: value })}
        />
        {when ? (
          <Filter
            label="Booked ahead"
            every="Any time"
            value={ahead}
            options={AHEAD_OPTIONS}
            onPick={value => set({ ahead: value })}
          />
        ) : (
          <>
            <Filter
              label="Status"
              every="Every status"
              value={status}
              options={STAGE_OPTIONS}
              onPick={value => set({ status: value })}
            />
            <Filter
              label="Hour booked"
              every="Any hour"
              value={hour}
              options={HOUR_OPTIONS}
              onPick={value => set({ hour: value })}
            />
          </>
        )}
        <Button onClick={clear} isDisabled={!isNarrow}>
          <Icon name="rotate-left" />
          <span>Clear filters</span>
        </Button>
      </Flex>
      <Panel
        titleProps={{ id: 'found', tabIndex: -1 }}
        title={
          <span role="status">{count(found, when ? 'no-show' : 'visit')}</span>
        }
      >
        {when ? (
          <NoShowTable
            rows={noShows}
            empty={empty}
            page={page}
            onPageChange={onPageChange}
          />
        ) : (
          <VisitTable
            rows={visits}
            caption="Today’s visits"
            hasClinicians
            empty={empty}
            pageSize={PAGE}
            page={page}
            onPageChange={onPageChange}
          />
        )}
      </Panel>
    </>
  );
}
