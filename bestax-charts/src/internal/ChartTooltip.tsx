import { usePrefixedClassNames } from '@allxsmith/bestax-bulma';
import type { SymbolType } from 'recharts';
import { Swatch } from './Swatch';

/** One line of a tooltip. */
export interface ChartTooltipRow {
  /** A key unique among the rows. */
  key: string;
  /** What the value is, such as the series' label. */
  name: string;
  /** The value, already written as text. */
  value: string;
  /** The CSS color of the swatch beside it, or none for no swatch. */
  color?: string | undefined;
  /** The shape the swatch draws in place of its square. */
  shape?: SymbolType | undefined;
  /** How opaque the swatch's fill is, for a value drawn faint, such as a band. */
  fillOpacity?: number | undefined;
}

interface ChartTooltipProps {
  /** A heading, such as the category under the pointer. */
  title?: string | undefined;
  rows: ChartTooltipRow[];
}

/**
 * The tooltip's content: a small Bulma `box` with a heading and a line per
 * value, which follows `Theme` and dark mode like any other box. Recharts
 * places it.
 */
export function ChartTooltip({ title, rows }: ChartTooltipProps) {
  const boxClass = usePrefixedClassNames('chart-tooltip', 'box', 'p-2');
  const titleClass = usePrefixedClassNames(
    'chart-tooltip-title',
    'is-size-7',
    'has-text-weight-semibold',
    'mb-1'
  );
  const rowClass = usePrefixedClassNames(
    'chart-tooltip-row',
    'is-flex',
    'is-align-items-center',
    'is-gap-1',
    'is-size-7'
  );
  const valueClass = usePrefixedClassNames(
    'ml-auto',
    'pl-3',
    'has-text-weight-semibold'
  );
  if (!title && rows.length === 0) return null;
  return (
    <div className={boxClass}>
      {title ? <p className={titleClass}>{title}</p> : null}
      {rows.map(row => (
        <div key={row.key} className={rowClass}>
          {row.color ? (
            <Swatch
              color={row.color}
              shape={row.shape}
              fillOpacity={row.fillOpacity}
            />
          ) : null}
          <span>{row.name}</span>
          <span className={valueClass}>{row.value}</span>
        </div>
      ))}
    </div>
  );
}
