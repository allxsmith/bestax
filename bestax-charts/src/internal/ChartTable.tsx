import {
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
  usePrefixedClassNames,
} from '@allxsmith/bestax-bulma';

/** A chart's data as a table: a header row, then one row per item. */
export interface ChartTableData {
  /** The column headers, the first of them over the row headers. */
  columns: string[];
  /** Each row's header cell, then its values, already written as text. */
  rows: { header: string; cells: string[] }[];
}

interface ChartTableProps extends ChartTableData {
  /** The table's caption: the chart's name. */
  caption: string;
  /** Shows the table on screen, not only to screen readers. */
  visible: boolean;
}

/**
 * The data table every chart renders beside its drawing, so a screen reader
 * can read the numbers the drawing shows (WAI's complex images guidance). It's
 * visually hidden with Bulma's `is-sr-only` unless the chart shows it.
 */
export function ChartTable({
  caption,
  columns,
  rows,
  visible,
}: ChartTableProps) {
  const tableClass = usePrefixedClassNames('chart-table');
  const captionClass = usePrefixedClassNames('is-sr-only');
  return (
    <Table
      className={tableClass}
      isNarrow
      isFullwidth
      visibility={visible ? undefined : 'sr-only'}
    >
      {/* The figure already shows the chart's name when it shows one, so
          the caption names the table without repeating it on screen. */}
      <caption className={captionClass}>{caption}</caption>
      <Thead>
        <Tr>
          {columns.map((column, index) => (
            <Th key={index} scope="col">
              {column}
            </Th>
          ))}
        </Tr>
      </Thead>
      <Tbody>
        {rows.map((row, index) => (
          <Tr key={index}>
            <Th scope="row">{row.header}</Th>
            {row.cells.map((cell, cellIndex) => (
              <Td key={cellIndex}>{cell}</Td>
            ))}
          </Tr>
        ))}
      </Tbody>
    </Table>
  );
}
