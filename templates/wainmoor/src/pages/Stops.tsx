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
import { useBoard } from '../board.tsx';
import { StopTable, VanLink, type VanStop } from '../composites/StopTable.tsx';
import { Panel } from '../composites/Panel.tsx';
import { useTitle } from '../composites/useTitle.ts';
import { useWidth } from '../composites/useWidth.ts';
import { isLate, REASONS } from '../data/day.ts';
import { count, time } from '../data/format.ts';
import { daysIn, PERIODS, type Failure } from '../data/history.ts';
import { VANS, YARDS, type Van } from '../data/vans.ts';

const PAGE = 20;

const STATUSES: {
  id: string;
  label: string;
  has: (stop: VanStop) => boolean;
}[] = [
  { id: 'to-come', label: 'To come', has: stop => !stop.isDone },
  {
    id: 'may-miss',
    label: 'May miss',
    has: stop => !stop.isDone && isLate(stop),
  },
  {
    id: 'made',
    label: 'Made',
    has: stop => stop.isDone && !stop.failed,
  },
  {
    id: 'missed',
    label: 'Missed its hour',
    has: stop => stop.isDone && isLate(stop),
  },
  { id: 'failed', label: 'Failed', has: stop => stop.failed !== undefined },
];

/** A choice that narrows the list, or nothing. */
function Filter({
  label,
  every,
  value,
  options,
  onPick,
}: {
  label: string;
  every: string;
  value: string;
  options: readonly { id: string; label: string }[];
  onPick: (value: string) => void;
}) {
  return (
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
}

const named = (names: readonly string[]) =>
  names.map(name => ({ id: name, label: name }));

const VAN_OPTIONS = VANS.map(({ id, round }) => ({
  id,
  label: `${id} ${round}`,
}));

/** Failed stops of the days before this one. */
function FailureTable({
  failures,
  empty,
  page,
  onPageChange,
}: {
  failures: Failure[];
  empty: ReactNode;
  page: number;
  onPageChange: (page: number) => void;
}) {
  const isPhone = useWidth() === 'phone';
  const columns: (DataTableColumn<Failure> | false)[] = [
    {
      id: 'date',
      header: 'Day',
      accessor: one => one.day,
      format: (_, one) => one.date,
    },
    { id: 'van', header: 'Van', cell: one => <VanLink van={one.van} /> },
    { id: 'no', header: 'Stop', isRowHeader: true },
    !isPhone && {
      id: 'address',
      header: 'Address',
      format: (_, one) => `${one.address}, ${one.van.round}`,
    },
    {
      id: 'reason',
      header: 'Reason',
      cell: one => (
        <>
          {one.reason}
          {isPhone && <span className="under is-quiet">{one.address}</span>}
        </>
      ),
    },
  ];
  return (
    <DataTable
      className="stops"
      caption={<span className="is-sr-only">Failed stops</span>}
      columns={columns.filter(column => column !== false)}
      data={failures}
      isFullwidth
      empty={empty}
      pageSize={PAGE}
      page={page}
      onPageChange={onPageChange}
    />
  );
}

/**
 * Every stop, narrowed by what the address says, so a chart's bar opens the
 * stops it counts and the list can be shared: today's by status and promised
 * hour, or the failed ones of the last weeks by reason.
 */
export function Stops() {
  useTitle('Stops');
  const { day } = useBoard();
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

  const today: VanStop[] = day.rounds
    .flatMap(({ van, stops }) => stops.map(stop => ({ ...stop, van })))
    .sort((one, two) => one.at - two.at);
  const hours = [...new Set(today.map(stop => stop.closes))]
    .sort((one, two) => one - two)
    .map(closes => ({ id: time(closes), label: time(closes) }));

  const when = PERIODS.find(({ id }) => id === search.get('when'));
  const van = read('van', VAN_OPTIONS);
  const yard = read('yard', named(YARDS));
  const status = read('status', STATUSES);
  const by = read('by', hours);
  const reason = read('reason', named(REASONS));

  const isHere = (one: { van: Van }) =>
    (!van || one.van.id === van) && (!yard || one.van.yard === yard);
  const has = STATUSES.find(({ id }) => id === status)?.has ?? (() => true);
  const stops = today.filter(
    stop => isHere(stop) && has(stop) && (!by || time(stop.closes) === by)
  );
  const failures = when
    ? daysIn(when.id)
        .flatMap(({ failures }) => failures)
        .filter(one => isHere(one) && (!reason || one.reason === reason))
        .sort((one, two) => two.day - one.day)
    : [];
  const isNarrow = Boolean(van || yard || (when ? reason : status || by));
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
  const clear = () =>
    widen({ van: '', yard: '', status: '', by: '', reason: '' });
  const found = when ? failures.length : stops.length;
  // The list may be shorter than when its address was kept.
  const page = Math.min(
    Math.max(1, Math.floor(Number(search.get('page'))) || 1),
    Math.max(1, Math.ceil(found / PAGE))
  );
  const onPageChange = (next: number) =>
    set({ page: next > 1 ? String(next) : '' });

  const empty = (
    <EmptyState
      size="medium"
      icon={<Icon name="magnifying-glass" />}
      title="No stop fits these filters"
      titleAs="h3"
      description={
        yard
          ? `${yard} has none. The other yard may.`
          : 'Take one off to see more.'
      }
    >
      <EmptyState.Actions>
        {yard && (
          <Button color="primary" onClick={() => widen({ yard: '' })}>
            Show both yards
          </Button>
        )}
        <Button onClick={clear}>Clear filters</Button>
      </EmptyState.Actions>
    </EmptyState>
  );
  return (
    <>
      <Title as="h1" size="1" mb="5">
        Stops
      </Title>
      <SegmentedControl
        aria-label="When"
        color="primary"
        value={when?.id ?? 'today'}
        onChange={next =>
          set({
            when: next === 'today' ? '' : next,
            status: '',
            by: '',
            reason: next === 'today' ? '' : reason,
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
        {when ? (
          <Filter
            label="Reason"
            every="Every reason"
            value={reason}
            options={named(REASONS)}
            onPick={value => set({ reason: value })}
          />
        ) : (
          <>
            <Filter
              label="Status"
              every="Every status"
              value={status}
              options={STATUSES}
              onPick={value => set({ status: value })}
            />
            <Filter
              label="Promise ends"
              every="Any time"
              value={by}
              options={hours}
              onPick={value => set({ by: value })}
            />
          </>
        )}
        <Filter
          label="Yard"
          every="Both yards"
          value={yard}
          options={named(YARDS)}
          onPick={value => set({ yard: value })}
        />
        <Filter
          label="Van"
          every="Every van"
          value={van}
          options={VAN_OPTIONS}
          onPick={value => set({ van: value })}
        />
        <Button onClick={clear} isDisabled={!isNarrow}>
          <Icon name="rotate-left" />
          <span>Clear filters</span>
        </Button>
      </Flex>
      <Panel
        titleProps={{ id: 'found', tabIndex: -1 }}
        title={
          <span role="status">
            {count(found, when ? 'failed stop' : 'stop')}
          </span>
        }
      >
        {when ? (
          <FailureTable
            failures={failures}
            empty={empty}
            page={page}
            onPageChange={onPageChange}
          />
        ) : (
          <StopTable
            stops={stops}
            caption="Today's stops"
            hasVans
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
