// What goes round a list of results: the line over it, with how many there
// are and what they are, a sort, a switch between views and actions such as
// Save search; the empty state when nothing matches, with a way back; and
// the pager under it. The list itself is the page's.
import { useState, type ReactNode } from 'react';
import {
  Block,
  Box,
  Button,
  EmptyState,
  Flex,
  Icon,
  Pagination,
  Paragraph,
  SegmentedControl,
  Select,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';

/** What the results are called: one word for any number, or one and many. */
export type Noun = string | [one: string, many: string];

/** The noun for a count: "1 job", "38 jobs". */
export function nounFor(noun: Noun, count: number): string {
  if (typeof noun === 'string') return noun;
  return count === 1 ? noun[0] : noun[1];
}

export interface ResultsOption {
  value: string;
  label: string;
  /** A Font Awesome name, for a view. */
  icon?: string;
}

export interface ResultsSort {
  value: string;
  options: ResultsOption[];
  onChange: (value: string) => void;
  /** What the select is called, shown beside it from a tablet up. */
  label?: string;
}

export interface ResultsViews {
  value: string;
  options: ResultsOption[];
  onChange: (value: string) => void;
  /** What the switch is called to a screen reader. */
  label?: string;
}

export interface ResultsBarProps {
  /** How many results there are now. */
  count: number;
  /** What they are, such as "jobs" or `['home', 'homes']`. */
  noun: Noun;
  /**
   * How many there are with no filter. Given it, the line reads "Showing 2
   * of 8 projects"; without it, "38 jobs" with the count in bold.
   */
  total?: number;
  /** What the results are for, after the count: "for designer near Sablewater". */
  context?: ReactNode;
  sort?: ResultsSort;
  /** A switch between ways to show the results. Hidden on a phone, as `actions` are. */
  views?: ResultsViews;
  /**
   * The button that opens the filters where they aren't on the page, such
   * as the filter-panel block's FiltersButton.
   */
  filters?: ReactNode;
  /** Buttons at the end, such as Save search. Hidden on a phone. */
  actions?: ReactNode;
}

/** The line over the results. Its count is a status, so a change is announced. */
export function ResultsBar({
  count,
  noun,
  total,
  context,
  sort,
  views,
  filters,
  actions,
}: ResultsBarProps) {
  const word = nounFor(noun, total ?? count);
  return (
    <Flex alignItems="center" flexWrap="wrap" gap="1.5">
      <Block mb="0" mr="auto" role="status">
        {total === undefined ? (
          <Paragraph>
            <Strong textSize="5">
              {count} {word}
            </Strong>
            {context && <> {context}</>}
          </Paragraph>
        ) : (
          <Paragraph textSize="7" textColor="grey">
            Showing {count} of {total} {word}
            {context && <> {context}</>}
          </Paragraph>
        )}
      </Block>
      {filters}
      {sort && (
        <Flex alignItems="center" gap="1">
          <Span textColor="grey" displayMobile="none" aria-hidden="true">
            {sort.label ?? 'Sort'}
          </Span>
          <Select
            aria-label={sort.label ?? 'Sort'}
            value={sort.value}
            onChange={event => sort.onChange(event.target.value)}
          >
            {sort.options.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </Flex>
      )}
      {views && (
        <Block mb="0" displayMobile="none">
          <SegmentedControl
            aria-label={views.label ?? 'View'}
            color="primary"
            value={views.value}
            onChange={views.onChange}
          >
            {views.options.map(option => (
              <SegmentedControl.Segment key={option.value} value={option.value}>
                {option.icon && <Icon name={option.icon} />}
                <Span>{option.label}</Span>
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
        </Block>
      )}
      {actions && (
        <Flex alignItems="center" gap="1" displayMobile="none">
          {actions}
        </Flex>
      )}
    </Flex>
  );
}

export interface ResultsEmptyProps {
  /** Such as `No projects match "quill"`. */
  title: ReactNode;
  /** A line on what to try. */
  description?: ReactNode;
  /** A Font Awesome name. */
  icon?: string;
  /** Takes the filters or the search off. With it, the clear button shows. */
  onClear?: () => void;
  clearLabel?: string;
  /** More ways on, after the clear button: links to wider searches. */
  children?: ReactNode;
  /** Draws it in a box, where the list it stands in for is one. */
  boxed?: boolean;
}

/** What stands where the results would, when nothing matches. */
export function ResultsEmpty({
  title,
  description,
  icon = 'magnifying-glass',
  onClear,
  clearLabel = 'Clear filters',
  children,
  boxed = false,
}: ResultsEmptyProps) {
  const empty = (
    <EmptyState
      icon={<Icon name={icon} size="large" />}
      color="primary"
      title={title}
      titleAs="h2"
      description={description}
    >
      {(onClear || children) && (
        <Flex justifyContent="center" flexWrap="wrap" gap="1">
          {onClear && (
            <Button type="button" color="primary" isLight onClick={onClear}>
              <Icon name="xmark" />
              <Span>{clearLabel}</Span>
            </Button>
          )}
          {children}
        </Flex>
      )}
    </EmptyState>
  );
  return boxed ? <Box>{empty}</Box> : empty;
}

export interface ResultsPagerProps {
  /** The page shown, from 1. */
  page: number;
  /** How many pages there are. One or none draws nothing. */
  pages: number;
  onPageChange: (page: number) => void;
  /** What the pager is called to a screen reader. */
  label?: string;
}

/** The pages under the results: Previous, the numbers, Next. */
export function ResultsPager({
  page,
  pages,
  onPageChange,
  label = 'Pages of results',
}: ResultsPagerProps) {
  if (pages < 2) return null;
  return (
    <Pagination
      aria-label={label}
      align="centered"
      total={pages}
      current={page}
      onPageChange={onPageChange}
      previousLabel={
        <>
          <Icon name="chevron-left" size="small" mr="1" />
          <Span>Previous</Span>
        </>
      }
      nextLabel={
        <>
          <Span>Next</Span>
          <Icon name="chevron-right" size="small" ml="1" />
        </>
      }
    />
  );
}

export interface Pages<T> {
  /** The page shown, from 1. */
  page: number;
  setPage: (page: number) => void;
  pages: number;
  /** The items on this page. */
  items: T[];
}

/**
 * A list cut into pages. The page goes back to the first whenever the list
 * changes length, as a filter does to it, and never points past the last.
 */
export function usePages<T>(all: readonly T[], perPage: number): Pages<T> {
  // The page is kept with the length it was picked at, and a list of another
  // length puts it back to the first during the render, so a list that
  // comes back to an old length doesn't come back to its old page.
  const [picked, setPicked] = useState({ page: 1, length: all.length });
  if (picked.length !== all.length) {
    setPicked({ page: 1, length: all.length });
  }
  const pages = Math.max(1, Math.ceil(all.length / perPage));
  const page = picked.length === all.length ? picked.page : 1;
  const shown = Math.min(Math.max(1, page), pages);
  const setPage = (next: number) =>
    setPicked({ page: next, length: all.length });
  return {
    page: shown,
    setPage,
    pages,
    items: all.slice((shown - 1) * perPage, shown * perPage),
  };
}
