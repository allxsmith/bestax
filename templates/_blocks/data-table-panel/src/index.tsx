// A data table panel: a DataTable in a section box, with what a list page of
// an admin needs around it. Views as tabs with their counts, a search field
// and filters over the table, a bar of actions for the selected rows, and
// the range of rows shown with a choice of how many to a page under it.
import { useId, type ReactNode } from 'react';
import {
  Block,
  DataTable,
  Flex,
  IconButton,
  Input,
  Paragraph,
  Select,
  Span,
  Strong,
  Tabs,
  Tag,
  useNumberFormat,
  type DataTableModel,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { SectionBox, type SectionBoxProps } from '../section-box';

export interface TableView {
  /** Names the view: the value the tab selects. */
  key: string;
  label: string;
  /** How many rows the view holds, beside its label. */
  count?: ReactNode;
}

export interface DataTablePanelProps<TRow> extends Omit<
  SectionBoxProps,
  'children' | 'flush'
> {
  /** The table, from `useDataTable`, which holds the rows and their state. */
  table: DataTableModel<TRow>;
  /** Names the table for a screen reader. */
  label: string;
  /** Views over the rows, as tabs over the panel, such as each status. */
  views?: TableView[];
  /** The view shown. */
  view?: string;
  /**
   * Called with a view's key when its tab is picked, for views kept in
   * state. Views kept in the address take `renderViewLink` instead.
   */
  onViewChange?: (key: string) => void;
  /**
   * The link a view's tab holds, such as a router's `Link` to the view's
   * address, with `aria-current="page"` while it's the view shown. Given the
   * view, what the link shows, and whether it's shown. Left out, the tab is
   * an `<a>` that calls `onViewChange`.
   */
  renderViewLink?: (
    view: TableView,
    children: ReactNode,
    active: boolean
  ) => ReactNode;
  /** The search field's label, said by a screen reader and shown as a hint. */
  searchLabel?: string;
  /** Filters after the search field, such as `Select`s that set a column's filter. */
  filters?: ReactNode;
  /** Controls at the end of the toolbar, such as a refresh button. */
  tools?: ReactNode;
  /** Actions for the selected rows, in the bar that shows once any are. */
  bulkActions?: (selected: string[]) => ReactNode;
  /** What the panel shows with no rows at all. */
  empty?: ReactNode;
  /** What it shows when the search and filters let no row through. */
  noResults?: ReactNode;
  /** A page of skeleton rows in place of the rows, while they load. */
  loading?: boolean;
  /** The choices for rows to a page, with `onPageSizeChange`. */
  pageSizes?: number[];
  onPageSizeChange?: (size: number) => void;
  /** What the rows are, for the range under the table: "workspaces". */
  noun?: string;
}

export function DataTablePanel<TRow>({
  table,
  label,
  views,
  view,
  onViewChange,
  renderViewLink,
  searchLabel = 'Search',
  filters,
  tools,
  bulkActions,
  empty,
  noResults,
  loading = false,
  pageSizes,
  onPageSizeChange,
  noun = 'rows',
  ...box
}: DataTablePanelProps<TRow>) {
  const { selected, page, pageSize } = table.state;
  const total = table.rowCount;
  const first = total === 0 ? 0 : pageSize ? (page - 1) * pageSize + 1 : 1;
  const last = pageSize ? Math.min(total, page * pageSize) : total;
  // Numbers in the page's LocaleProvider's locale, as the table writes its own.
  const number = useNumberFormat();
  const format = (n: number) => number(n);
  const sizeLabelId = useId();
  // The choices, with the size the table shows among them, so the select
  // never shows one size while the table pages by another.
  const sizes =
    pageSizes && pageSize !== undefined && !pageSizes.includes(pageSize)
      ? [...pageSizes, pageSize].sort((a, b) => a - b)
      : pageSizes;
  const link = (v: TableView, children: ReactNode, active: boolean) =>
    renderViewLink ? (
      renderViewLink(v, children, active)
    ) : (
      <a
        href={`#${encodeURIComponent(v.key)}`}
        aria-current={active ? 'page' : undefined}
        onClick={event => {
          event.preventDefault();
          onViewChange?.(v.key);
        }}
      >
        {children}
      </a>
    );

  return (
    <Block mb="0">
      {views && (
        <Tabs mb="4">
          <ul>
            {views.map(v => {
              const active = v.key === view;
              return (
                <Tabs.Item key={v.key} active={active}>
                  {link(
                    v,
                    <>
                      <span>{v.label}</span>
                      {v.count !== undefined && (
                        <Tag
                          isRounded
                          ml="2"
                          backgroundColor={active ? 'link' : undefined}
                          backgroundColorShade={active ? 'soft' : undefined}
                        >
                          <Span
                            textColor={active ? 'link' : undefined}
                            colorShade={active ? 'bold' : undefined}
                          >
                            {v.count}
                          </Span>
                        </Tag>
                      )}
                    </>,
                    active
                  )}
                </Tabs.Item>
              );
            })}
          </ul>
        </Tabs>
      )}
      <SectionBox flush {...box}>
        <Flex alignItems="center" flexWrap="wrap" gap="2" px="4" py="4">
          <Input
            aria-label={searchLabel}
            placeholder={searchLabel}
            iconLeftName="magnifying-glass"
            fieldClassName="mb-0"
            {...table.getSearchProps()}
          />
          {filters}
          {tools && (
            <Flex alignItems="center" gap="1" ml="auto">
              {tools}
            </Flex>
          )}
        </Flex>
        {selected.length > 0 && bulkActions && (
          <Flex
            alignItems="center"
            flexWrap="wrap"
            gap="2"
            px="4"
            py="2"
            bgColor="link"
            backgroundColorShade="soft"
          >
            <Strong textColor="link" colorShade="bold" mr="2">
              {format(selected.length)} selected
            </Strong>
            {bulkActions(selected)}
            <IconButton
              icon="xmark"
              aria-label="Clear the selection"
              size="small"
              color="text"
              ml="auto"
              onClick={() => table.setSelected([])}
            />
          </Flex>
        )}
        <Block px="2" mb="0">
          <DataTable
            table={table}
            aria-label={label}
            isFullwidth
            isHoverable
            isResponsive
            loading={loading}
            empty={empty}
            noResults={noResults}
          />
        </Block>
        {(loading || total > 0) && (
          <Flex
            alignItems="center"
            justifyContent="space-between"
            flexWrap="wrap"
            gap="3"
            px="4"
            pb="4"
          >
            <Paragraph textSize="7" textColor="grey">
              {loading
                ? `Loading ${noun}`
                : `Showing ${format(first)} to ${format(last)} of ${format(total)} ${noun}`}
            </Paragraph>
            {sizes && onPageSizeChange && (
              <Flex alignItems="center" gap="2">
                <Paragraph textSize="7" textColor="grey" id={sizeLabelId}>
                  Rows to a page
                </Paragraph>
                <Select
                  size="small"
                  aria-labelledby={sizeLabelId}
                  value={String(pageSize ?? '')}
                  onChange={event =>
                    onPageSizeChange(Number(event.target.value))
                  }
                >
                  {sizes.map(size => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </Select>
              </Flex>
            )}
          </Flex>
        )}
      </SectionBox>
    </Block>
  );
}
