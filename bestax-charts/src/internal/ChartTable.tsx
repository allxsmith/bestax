import { useId } from 'react';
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
 * can read the numbers the drawing shows (WAI's complex images guidance).
 *
 * Unless the chart shows it, it sits in a `div` visually hidden with Bulma's
 * `is-sr-only`, rather than taking the class itself: a table grows to fit its
 * cells whatever width it's given, and the clip hides it without taking it
 * out of layout, so a wide one, such as a heatmap's, would widen the page.
 * The `div`'s tiny width and hidden overflow keep it to the `div`. Shown, it
 * sits in Bulma's `table-container` (`Table`'s `isResponsive`), which scrolls
 * a wide one sideways inside itself, and which takes the table's name, from
 * its caption, for the scroll region a keyboard reaches while it overflows.
 */
export function ChartTable({
  caption,
  columns,
  rows,
  visible,
}: ChartTableProps) {
  const captionId = useId();
  const tableClass = usePrefixedClassNames('chart-table');
  const hiddenClass = usePrefixedClassNames('is-sr-only');
  const table = (
    <Table
      className={tableClass}
      isNarrow
      isFullwidth
      isResponsive={visible}
      aria-labelledby={captionId}
    >
      {/* The figure already shows the chart's name when it shows one, so
          the caption names the table without repeating it on screen. */}
      <caption id={captionId} className={hiddenClass}>
        {caption}
      </caption>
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
  return visible ? table : <div className={hiddenClass}>{table}</div>;
}
