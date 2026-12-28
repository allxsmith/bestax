/**
 * A timetable: times down the side, a column for each room, day or coach,
 * and whatever a template draws in each cell. A conference's talks by room,
 * a gym's classes by day, a school's lessons by day.
 *
 * On a wide window it is a real table, so a screen reader names each cell
 * by its time and its column. On a narrow one a table that wide would pan
 * sideways, so it folds into one list by time: each time a heading over the
 * items that start then.
 *
 * The block places things. What an item looks like, and the tabs, filters
 * and states around the timetable, belong to the template.
 */
import {
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  Block,
  Flex,
  Icon,
  Span,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { PaleTag } from '../pale-tones';
import './timetable.css';

export interface TimetableColumn {
  id: string;
  /** What heads the column: a room, a day. */
  label: ReactNode;
  /** A line under the label, such as a room's seats. */
  note?: ReactNode;
  /** Marks the column as today's: its header and cells take primary's soft shade. */
  current?: boolean;
}

export interface TimetableRow {
  id: string;
  /** What starts the row, usually a time. */
  label: ReactNode;
}

export interface TimetableItem {
  id: string;
  /** The `id` of its column. */
  column: string;
  /** The `id` of the row it starts in. */
  row: string;
  /** How many rows it runs over, for one longer than a row. */
  rowSpan?: number;
  /** Covers its cell edge to edge, with no padding round it. */
  fill?: boolean;
}

export interface TimetableSpan {
  /** The `id` of the row it takes. */
  row: string;
  /** What the row says across every column, such as "Lunch". */
  label: ReactNode;
  /** A Font Awesome name for the icon before the label. */
  icon?: string;
}

export interface TimetableProps<Item extends TimetableItem = TimetableItem> {
  /** What a screen reader calls the timetable. */
  label: string;
  columns: TimetableColumn[];
  rows: TimetableRow[];
  /** What goes in the cells. Items that share a column and a row stack. */
  items: Item[];
  /** Rows that say one thing across every column, such as a break. */
  spans?: TimetableSpan[];
  /**
   * Draws an item. `fold` says whether it sits in the table's cell or in
   * the narrow window's list, where it has the full width, and `column` is
   * the column it belongs to.
   */
  renderItem: (
    item: Item,
    context: { fold: 'grid' | 'list'; column: TimetableColumn }
  ) => ReactNode;
  /**
   * In the list, show only this column's items, for a timetable with a day
   * to a column, where a visitor picks the day. Left out, the list holds
   * every column's items, each under its column's label.
   */
  phoneColumn?: string;
  /**
   * Leaves the column's label off each item in the list, for a `renderItem`
   * that writes it inside the item.
   */
  hideColumnInList?: boolean;
  /**
   * Shown in place of the rows while there are no items, and in the list
   * also while `phoneColumn`'s column has none, so its words should suit
   * both.
   */
  empty?: ReactNode;
  /** Where the column headers stick as the page scrolls, such as a fixed navbar's height. */
  stickyTop?: string;
  /** The tag beside a current column's label. */
  currentLabel?: ReactNode;
  /** What the first column, the rows' labels, is called to a screen reader. */
  rowsLabel?: string;
  /** The widest window that gets the list: a phone's, or a tablet's too. */
  listUpTo?: 'mobile' | 'tablet';
  /** Draws a rule under each row and leaves the headers plain, as a calendar's week. */
  ruled?: boolean;
  /** Centers the column headers. */
  centered?: boolean;
  /** The heading each time gets in the list. */
  listHeading?: 'h2' | 'h3' | 'h4';
}

/**
 * The tag's own dark tint is the current column's shade, so on a dark page
 * it takes one darker than the page, as the column's items do. A light page
 * keeps the tag's own.
 */
const ON_CURRENT = {
  '--bulma-tag-background-l': 'calc(var(--bulma-scheme-main-l) - 4%)',
} as CSSProperties;

/** Bulma's breakpoints: a tablet starts at 769px and a desktop at 1024px. */
const LIST_QUERY = {
  mobile: '(max-width: 768px)',
  tablet: '(max-width: 1023px)',
};

function useMatches(query: string) {
  return useSyncExternalStore(
    onChange => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}

function SpanBar({ span }: { span: TimetableSpan }) {
  return (
    <Flex
      className="timetable-span"
      alignItems="center"
      gap="1.5"
      px="4"
      py="3"
      radius="normal"
    >
      {span.icon && <Icon name={span.icon} textColor="grey" />}
      <Span>{span.label}</Span>
    </Flex>
  );
}

export function Timetable<Item extends TimetableItem = TimetableItem>({
  label,
  columns,
  rows,
  items,
  spans = [],
  renderItem,
  phoneColumn,
  hideColumnInList = false,
  empty,
  stickyTop,
  currentLabel = 'Today',
  rowsLabel = 'Time',
  listUpTo = 'mobile',
  ruled = false,
  centered = false,
  listHeading = 'h3',
}: TimetableProps<Item>) {
  const list = useMatches(LIST_QUERY[listUpTo]);
  const spanOf = new Map(spans.map(span => [span.row, span]));
  const rowIndex = new Map(rows.map((row, index) => [row.id, index]));
  const columnOf = new Map(columns.map(column => [column.id, column]));
  // Items a timetable has no place for, in a row or a column it doesn't
  // name or in a row a span takes, are left out of both folds.
  const placed = items.filter(
    item =>
      rowIndex.has(item.row) &&
      columnOf.has(item.column) &&
      !spanOf.has(item.row)
  );
  const at = (row: string, column: string) =>
    placed.filter(item => item.row === row && item.column === column);

  if (list) {
    const shown = placed.filter(
      item => phoneColumn === undefined || item.column === phoneColumn
    );
    if (shown.length === 0 && empty !== undefined) return <>{empty}</>;
    const Heading = listHeading;
    return (
      <Block aria-label={label} role="group" className="timetable-list">
        {rows.map(row => {
          const span = spanOf.get(row.id);
          const here = shown
            .filter(item => item.row === row.id)
            .sort(
              (a, b) =>
                columns.indexOf(columnOf.get(a.column)!) -
                columns.indexOf(columnOf.get(b.column)!)
            );
          // A time with nothing to show has no heading either.
          if (!span && here.length === 0) return null;
          return (
            <Flex key={row.id} as="section" flexDirection="column" mb="5">
              <Flex alignItems="center" gap="1" mb="2">
                <Title as={Heading} textSize="6" mb="0">
                  {row.label}
                </Title>
                <Span className="timetable-rule" flexGrow="1" />
              </Flex>
              {span ? (
                <SpanBar span={span} />
              ) : (
                <Flex as="ul" role="list" flexDirection="column" gap="1">
                  {here.map(item => {
                    const column = columnOf.get(item.column)!;
                    return (
                      <li key={item.id}>
                        {phoneColumn === undefined && !hideColumnInList && (
                          <Span
                            display="block"
                            textSize="7"
                            textColor="grey"
                            textWeight="semibold"
                            mb="1"
                          >
                            {column.label}
                          </Span>
                        )}
                        {renderItem(item, { fold: 'list', column })}
                      </li>
                    );
                  })}
                </Flex>
              )}
            </Flex>
          );
        })}
      </Block>
    );
  }

  // The cells a longer item takes below its own, which get no cell.
  const covered = new Set<string>();
  // How many rows each starting cell runs over: its longest item, stopped
  // short of a span's row or the timetable's end.
  const reach = (row: number, column: string) => {
    const wanted = Math.max(
      1,
      ...at(rows[row].id, column).map(item => Math.floor(item.rowSpan ?? 1))
    );
    let rowSpan = 1;
    while (
      rowSpan < wanted &&
      row + rowSpan < rows.length &&
      !spanOf.has(rows[row + rowSpan].id) &&
      at(rows[row + rowSpan].id, column).length === 0
    )
      rowSpan++;
    return rowSpan;
  };

  return (
    <Table
      aria-label={label}
      isFullwidth
      className={[
        'timetable',
        ruled ? 'is-ruled' : 'is-open',
        centered ? 'is-centered' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={
        stickyTop === undefined
          ? undefined
          : ({ '--timetable-sticky-top': stickyTop } as CSSProperties)
      }
    >
      <Thead>
        <Tr>
          <Th scope="col" className="timetable-corner">
            <Span visibility="sr-only">{rowsLabel}</Span>
          </Th>
          {columns.map(column => (
            <Th
              key={column.id}
              scope="col"
              className={column.current ? 'is-current' : undefined}
            >
              <Block className="timetable-head" mb="0" radius="normal">
                <Flex
                  alignItems="center"
                  justifyContent={centered ? 'center' : undefined}
                  flexWrap="wrap"
                  gap="1"
                >
                  <Span textWeight="semibold">{column.label}</Span>
                  {column.current && (
                    <PaleTag color="primary" isRounded style={ON_CURRENT}>
                      {currentLabel}
                    </PaleTag>
                  )}
                </Flex>
                {/* Grey is too pale on the current column's tint. */}
                {column.note !== undefined && (
                  <Span
                    display="block"
                    textSize="7"
                    textColor={column.current ? undefined : 'grey'}
                    textWeight="normal"
                  >
                    {column.note}
                  </Span>
                )}
              </Block>
            </Th>
          ))}
        </Tr>
      </Thead>
      <Tbody>
        {placed.length === 0 && empty !== undefined ? (
          <Tr>
            <Td colSpan={columns.length + 1}>{empty}</Td>
          </Tr>
        ) : (
          rows.map((row, index) => {
            const span = spanOf.get(row.id);
            return (
              <Tr key={row.id}>
                <Th scope="row" className="timetable-time">
                  {row.label}
                </Th>
                {span ? (
                  <Td colSpan={columns.length}>
                    <SpanBar span={span} />
                  </Td>
                ) : (
                  columns.map(column => {
                    if (covered.has(`${index}:${column.id}`)) return null;
                    const here = at(row.id, column.id);
                    const rowSpan = reach(index, column.id);
                    for (let below = 1; below < rowSpan; below++)
                      covered.add(`${index + below}:${column.id}`);
                    const fill = here.length === 1 && here[0].fill === true;
                    return (
                      <Td
                        key={column.id}
                        rowSpan={rowSpan > 1 ? rowSpan : undefined}
                        className={[
                          'timetable-cell',
                          column.current ? 'is-current' : '',
                          fill ? 'is-fill' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {here.length > 0 && (
                          <Flex
                            className="timetable-stack"
                            flexDirection="column"
                            gap="1"
                          >
                            {here.map(item => (
                              <Block
                                key={item.id}
                                className="timetable-item"
                                mb="0"
                              >
                                {renderItem(item, { fold: 'grid', column })}
                              </Block>
                            ))}
                          </Flex>
                        )}
                      </Td>
                    );
                  })
                )}
              </Tr>
            );
          })
        )}
      </Tbody>
    </Table>
  );
}
