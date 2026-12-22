// A league table: the teams in order, each with its place, its mark and
// name, the columns its sport counts, and its last results, with a line
// under the places that go on to the playoffs. It sits flush in a section
// box. On a phone it keeps the columns marked for one and a long name wraps
// onto a second line, and the last results wait for a desktop.
import { Fragment, type ReactNode } from 'react';
import {
  Flex,
  Span,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import { FormChips, TeamName, type LeagueTeam } from '../league-kit';
import './standings.css';

export interface StandingsColumn {
  /** Names the column's value in each row's `values`. */
  key: string;
  /** Its heading, short: "W", "Pct", "+/-". */
  label: string;
  /** What the heading stands for: "Wins". A screen reader reads it in place of the label, and a mouse shows it. */
  title?: string;
  /** Keeps the column on a phone. Left out, it shows from a tablet up. */
  onPhone?: boolean;
}

export interface StandingsRow {
  team: LeagueTeam;
  /** The row's value for each column, by the column's `key`. */
  values: Record<string, ReactNode>;
  /** Its last results, oldest first: "WLWWW". */
  form?: string;
  /** Something after the name, such as a seed's Tag. It waits for a tablet. */
  badge?: ReactNode;
}

export interface StandingsProps {
  /** What the table is called to a screen reader, such as "Millwheel Division standings". */
  label: string;
  columns: StandingsColumn[];
  /** The teams, in order. */
  rows: StandingsRow[];
  /** The column the table is sorted by, drawn bold: a column's `key`. */
  sortedBy?: string;
  /** Which way `sortedBy` runs: most first, or fewest first, as games behind does. */
  sortDirection?: 'descending' | 'ascending';
  /** A line under this many of the rows, such as the teams that reach the playoffs. */
  cutAfter?: number;
  /** What the line says. */
  cutLabel?: string;
  /** The heading over the teams. */
  teamLabel?: string;
  /** The heading over the last results. */
  formLabel?: string;
  /** The first row's place, for a table that carries on from another. */
  start?: number;
  /** What shows with no rows, such as an `EmptyState`. */
  empty?: ReactNode;
}

/** A column's short heading. A screen reader reads what it stands for instead. */
export function ColumnHead({
  label,
  title,
}: Pick<StandingsColumn, 'label' | 'title'>) {
  if (!title) return <>{label}</>;
  return (
    <>
      <abbr title={title} aria-hidden>
        {label}
      </abbr>
      <Span visibility="sr-only">{title}</Span>
    </>
  );
}

export function Standings({
  label,
  columns,
  rows,
  sortedBy,
  sortDirection = 'descending',
  cutAfter,
  cutLabel = 'Playoff line',
  teamLabel = 'Team',
  formLabel = 'Last 5',
  start = 1,
  empty,
}: StandingsProps) {
  if (rows.length === 0 && empty) return <>{empty}</>;
  const hasForm = rows.some(row => row.form);
  const phone = (column: StandingsColumn) =>
    column.onPhone ? undefined : 'none';
  // The last column keeps the box's own padding at its edge. With last
  // results after it, that is their column from a desktop up.
  const edge = (c: number) =>
    c === columns.length - 1 && !hasForm ? '5' : undefined;
  // The last results wait for a desktop, so on a tablet the edge is the last
  // column, and on a phone the last one a phone keeps.
  const lastOnPhone = columns.filter(column => column.onPhone).at(-1);
  const touchEdge = (column: StandingsColumn) =>
    [
      column === lastOnPhone && 'is-phone-edge',
      column === columns.at(-1) && 'is-tablet-edge',
    ]
      .filter(Boolean)
      .join(' ') || undefined;
  return (
    <Table
      className="league-standings"
      isFullwidth
      isHoverable
      isResponsive
      aria-label={label}
      mb="0"
    >
      <Thead>
        <Tr>
          <Th isNarrow pl="5">
            <Span aria-hidden>#</Span>
            <Span visibility="sr-only">Place</Span>
          </Th>
          <Th className="league-standings-team">{teamLabel}</Th>
          {columns.map((column, c) => (
            <Th
              key={column.key}
              isAligned="right"
              isNarrow
              className={touchEdge(column)}
              displayMobile={phone(column)}
              pr={edge(c)}
              aria-sort={column.key === sortedBy ? sortDirection : undefined}
            >
              <ColumnHead label={column.label} title={column.title} />
            </Th>
          ))}
          {hasForm && (
            <Th isNarrow displayTouch="none" pr="5">
              {formLabel}
            </Th>
          )}
        </Tr>
      </Thead>
      <Tbody>
        {rows.map((row, k) => (
          <Fragment key={row.team.id}>
            <Tr>
              <Td isVcentered isNarrow pl="5">
                <Span textWeight="semibold" textColor="grey">
                  {start + k}
                </Span>
              </Td>
              <Th
                scope="row"
                isVcentered
                className="league-standings-team"
                textWeight="normal"
              >
                <Flex alignItems="center" gap="2">
                  <TeamName team={row.team} sub={row.team.detail} isClipped />
                  {row.badge && (
                    <Span displayMobile="none" flexShrink="0">
                      {row.badge}
                    </Span>
                  )}
                </Flex>
              </Th>
              {columns.map((column, c) => (
                <Td
                  key={column.key}
                  isVcentered
                  isAligned="right"
                  isNarrow
                  className={touchEdge(column)}
                  displayMobile={phone(column)}
                  pr={edge(c)}
                >
                  {column.key === sortedBy ? (
                    <Span textWeight="bold">{row.values[column.key]}</Span>
                  ) : (
                    row.values[column.key]
                  )}
                </Td>
              ))}
              {hasForm && (
                <Td isVcentered isNarrow displayTouch="none" pr="5">
                  {row.form && <FormChips form={row.form} />}
                </Td>
              )}
            </Tr>
            {cutAfter === k + 1 && k + 1 < rows.length && (
              <Tr>
                <Td colSpan={columns.length + (hasForm ? 3 : 2)} p="0">
                  <Flex
                    className="league-standings-cut"
                    alignItems="center"
                    gap="3"
                    px="5"
                    py="1"
                  >
                    <Span
                      textSize="7"
                      textWeight="semibold"
                      textTransform="uppercase"
                      textColor="primary"
                      colorShade="on-scheme"
                    >
                      {cutLabel}
                    </Span>
                  </Flex>
                </Td>
              </Tr>
            )}
          </Fragment>
        ))}
      </Tbody>
    </Table>
  );
}
