import { useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Button,
  Checkbox,
  DataTable,
  Icon,
  Input,
  Popover,
  Select,
  type DataTableColumn,
  type DataTableSort,
} from '@allxsmith/bestax-bulma';
import type { Board, Thing } from '../board';
import { focusIfLost } from '../blocks/lost-focus';
import { Face } from '../composites/art';
import { useBookColors } from '../composites/Book';
import { Needs, Strip, Views, Wall } from '../composites/Page';
import { StageTag } from '../composites/StageTag';
import { useDone } from '../composites/useDone';
import { useIsDesktop, useKept, usePicked, useTitle } from '../hooks';
import {
  currentShelf,
  isLate,
  leftOn,
  needsFirst,
  personOf,
  STAGE_NAMES,
  STAGES,
} from '../reading';
import { useWork } from '../work';
import { capital, count, firstName, many, shortDay } from '../write';

/** What the list is narrowed to. Each is a key in the address too. */
const PARTS = ['who', 'area', 'stage', 'only'] as const;
type Narrow = Partial<Record<(typeof PARTS)[number], string>>;

const isSame = (a: Narrow, b: Narrow) =>
  PARTS.every(part => (a[part] ?? '') === (b[part] ?? ''));

const isStuck = (board: Board, thing: Thing) =>
  isLate(board, thing) || needsFirst(board, thing).length > 0;

const dueOf = (board: Board, thing: Thing) =>
  thing.due
    ? `${shortDay(thing.due)}${isLate(board, thing) ? ', late' : ''}`
    : 'No date yet';

/** A size as a strip of the book's color, filled as far as it's done. */
const SizeBar = ({ thing }: { thing: Thing }) => {
  const colors = useBookColors();
  return (
    <span className="size">
      <span
        className="size-bar"
        style={{ ...colors(thing), width: thing.days * 9 }}
        aria-hidden="true"
      />
      {thing.days}
    </span>
  );
};

/** Names what's picked, so it's one press away the next time. */
function SaveView({
  isNew,
  onSave,
}: {
  isNew: boolean;
  onSave: (name: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  return (
    <Popover
      ariaLabel="Save this view"
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger={
        <Button
          isRounded
          className="is-plain"
          disabled={!isNew}
          title={isNew ? undefined : 'Filter the list first'}
        >
          <Icon name="plus" size="small" />
          <span>Save this view</span>
        </Button>
      }
    >
      <Popover.Body>
        <form
          className="narrow"
          onSubmit={event => {
            event.preventDefault();
            if (!name.trim()) return;
            onSave(name.trim());
            setName('');
            setIsOpen(false);
          }}
        >
          <Input
            label="What to call it"
            value={name}
            maxLength={30}
            autoComplete="off"
            onChange={event => setName(event.target.value)}
          />
          <Button
            type="submit"
            color="primary"
            isRounded
            disabled={!name.trim()}
          >
            Save
          </Button>
        </form>
      </Popover.Body>
    </Popover>
  );
}

export function List() {
  const { board } = useWork();
  const isDesktop = useIsDesktop();
  const [params, pick] = usePicked();
  const [saved, setSaved] = useKept<{ name: string; narrow: Narrow }[]>(
    'tallshelf-views',
    []
  );
  const [sort, setSort] = useState<DataTableSort[]>([
    { id: 'due', direction: 'ascending' },
  ]);
  const { tick, bar } = useDone();
  const viewsRef = useRef<HTMLDivElement>(null);
  useTitle('List');

  const narrow: Narrow = Object.fromEntries(
    PARTS.flatMap(part => {
      const value = params.get(part);
      return value ? [[part, value]] : [];
    })
  );
  const show = (next: Narrow) =>
    pick(Object.fromEntries(PARTS.map(part => [part, next[part] ?? null])));
  const change = (part: (typeof PARTS)[number], value: string) =>
    pick({ [part]: value || null });

  const first = board.areas[0]!;
  const views: { name: string; narrow: Narrow }[] = [
    { name: 'Left to do', narrow: {} },
    { name: 'Late or stuck', narrow: { only: 'stuck' } },
    { name: first.name, narrow: { area: first.id } },
    { name: 'Mine', narrow: { who: board.you } },
    ...saved,
  ];
  const at = views.findIndex(view => isSame(view.narrow, narrow));
  const isOwn = at >= views.length - saved.length;

  const rows = leftOn(board, currentShelf(board)).filter(
    thing =>
      (!narrow.who || thing.who === narrow.who) &&
      (!narrow.area || thing.area === narrow.area) &&
      (!narrow.stage || thing.stage === narrow.stage) &&
      (narrow.only !== 'stuck' || isStuck(board, thing))
  );
  const late = rows.filter(thing => isLate(board, thing)).length;
  const tied = rows.filter(thing => needsFirst(board, thing).length).length;
  const narrowed = PARTS.filter(part => narrow[part]).length;

  const by = sort[0];

  /** The same order as the table's, for the list a narrow screen has. */
  const inOrder = by
    ? [...rows].sort(
        (a, b) =>
          (a.due ?? '9999').localeCompare(b.due ?? '9999') *
          (by.direction === 'descending' ? -1 : 1)
      )
    : rows;

  const columns: DataTableColumn<Thing>[] = [
    {
      id: 'done',
      header: 'Done',
      width: '4rem',
      cell: thing => (
        <Checkbox
          aria-label={`Mark ${thing.title} done`}
          checked={false}
          onChange={() => void tick(thing)}
        />
      ),
    },
    {
      id: 'title',
      header: 'What',
      accessor: 'title',
      isRowHeader: true,
      cell: thing => (
        <>
          <Link to={`/things/${thing.n}`}>{thing.title}</Link>
          <Needs thing={thing} />
        </>
      ),
    },
    {
      id: 'who',
      header: 'Who',
      accessor: thing => personOf(board, thing.who).name,
      cell: thing => {
        const person = personOf(board, thing.who);
        return (
          <span className="who">
            <Face person={person} size={28} />
            {firstName(person.name)}
          </span>
        );
      },
    },
    {
      id: 'days',
      header: 'Days',
      accessor: 'days',
      cell: thing => <SizeBar thing={thing} />,
    },
    {
      id: 'due',
      header: 'Due',
      sortable: true,
      accessor: thing => thing.due ?? '9999',
      cell: thing => (
        <span className={`figure${isLate(board, thing) ? ' is-late' : ''}`}>
          {dueOf(board, thing)}
        </span>
      ),
    },
    {
      id: 'stage',
      header: 'Where it is',
      accessor: 'stage',
      cell: thing => <StageTag stage={thing.stage} />,
    },
  ];

  const nothing = (
    <p className="nothing">
      {narrowed
        ? 'Nothing left to do matches that.'
        : 'Nothing is left to do on this shelf.'}
    </p>
  );

  return (
    <>
      <Wall
        title={`What’s left${!by || by.id === 'due' ? `, ${by?.direction === 'descending' ? 'latest' : 'soonest'} first` : ''}`}
        lead={
          rows.length
            ? `${many(rows.length, 'thing')}. ${late ? `${capital(count(late))} ${late === 1 ? 'is' : 'are'}` : 'None is'} late, and ${tied ? `${count(tied)} ${tied === 1 ? 'needs' : 'need'}` : 'none needs'} something else first.`
            : 'Nothing at all.'
        }
        actions={<Views at="/list" />}
      />
      <div className="page">
        <div ref={viewsRef} className="list-views" tabIndex={-1}>
          {views.map((view, index) => (
            <Button
              key={`${index}-${view.name}`}
              isRounded
              color={index === at ? 'primary' : undefined}
              aria-pressed={index === at}
              onClick={() => show(view.narrow)}
            >
              {index === at ? <Icon name="star" size="small" /> : null}
              <span>{view.name}</span>
            </Button>
          ))}
          {at >= 0 && isOwn ? (
            <Button
              isRounded
              className="is-plain"
              onClick={() => {
                setSaved(
                  saved.filter(({ narrow: own }) => !isSame(own, narrow))
                );
                show({});
                requestAnimationFrame(() => focusIfLost(viewsRef.current));
              }}
            >
              Forget this view
            </Button>
          ) : (
            <SaveView
              isNew={at < 0}
              onSave={name => {
                setSaved([...saved, { name, narrow }]);
                requestAnimationFrame(() => focusIfLost(viewsRef.current));
              }}
            />
          )}
          <Popover
            className="list-filter"
            position="bottom-right"
            ariaLabel="Filter"
            trigger={
              <Button isRounded>
                <Icon name="filter" size="small" />
                <span>Filter{narrowed ? ` (${narrowed})` : ''}</span>
              </Button>
            }
          >
            <Popover.Body>
              <div className="narrow">
                <Select
                  label="Who"
                  value={narrow.who ?? ''}
                  onChange={event => change('who', event.target.value)}
                >
                  <option value="">Everyone</option>
                  {board.people.map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </Select>
                <Select
                  label="Part of"
                  value={narrow.area ?? ''}
                  onChange={event => change('area', event.target.value)}
                >
                  <option value="">Everything</option>
                  {board.areas.map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </Select>
                <Select
                  label="Where it is"
                  value={narrow.stage ?? ''}
                  onChange={event => change('stage', event.target.value)}
                >
                  <option value="">Anywhere</option>
                  {STAGES.filter(stage => stage !== 'done').map(stage => (
                    <option key={stage} value={stage}>
                      {STAGE_NAMES[stage]}
                    </option>
                  ))}
                </Select>
                <Checkbox
                  checked={narrow.only === 'stuck'}
                  onChange={event =>
                    change('only', event.target.checked ? 'stuck' : '')
                  }
                >
                  Only what’s late or stuck
                </Checkbox>
                <Button isRounded onClick={() => show({})}>
                  Show everything
                </Button>
              </div>
            </Popover.Body>
          </Popover>
        </div>
        {bar}
        <Box className="slab is-flush">
          {isDesktop ? (
            <DataTable
              className="list-table"
              aria-label="What’s left"
              columns={columns}
              data={rows}
              getRowId={thing => String(thing.n)}
              sort={sort}
              onSortChange={setSort}
              rowProps={thing =>
                ({ 'data-thing': thing.n }) as Record<string, unknown>
              }
              empty={nothing}
              isFullwidth
            />
          ) : rows.length ? (
            <ul className="lines">
              {inOrder.map(thing => (
                <li key={thing.n} data-thing={thing.n}>
                  <Checkbox
                    aria-label={`Mark ${thing.title} done`}
                    checked={false}
                    onChange={() => void tick(thing)}
                  />
                  <Strip thing={thing} />
                  <div className="line-words">
                    <Link to={`/things/${thing.n}`}>{thing.title}</Link>
                    <p
                      className={
                        isLate(board, thing)
                          ? 'is-late is-small'
                          : 'is-quiet is-small'
                      }
                    >
                      {dueOf(board, thing)}, {many(thing.days, 'day')}
                    </p>
                    <Needs thing={thing} />
                  </div>
                  <Face person={personOf(board, thing.who)} />
                </li>
              ))}
            </ul>
          ) : (
            nothing
          )}
        </Box>
      </div>
    </>
  );
}
