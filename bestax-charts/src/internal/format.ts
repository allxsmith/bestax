import { useNumberFormat } from '@allxsmith/bestax-bulma';

/** Writes a value for the axes, the tooltip, the labels and the data table. */
export type ChartValueFormatter = (value: number) => string;

/** A formatter that writes any value a chart may meet in its data. */
export type ChartFormat = (value: unknown) => string;

/**
 * How a chart writes its values: with `valueFormatter` when one is given,
 * otherwise as `useNumberFormat` writes a number, which follows the
 * `LocaleProvider`'s locale, and then `unit`. A pair of numbers, such as a
 * floating bar's range, is written as `"low – high"` with both ends formatted
 * the same way. A value that isn't a number or such a pair, such as a gap in
 * the data, is written as text, or as nothing for `null` and `undefined`.
 */
export function useChartFormat(
  valueFormatter: ChartValueFormatter | undefined,
  unit: string | undefined
): ChartFormat {
  const formatNumber = useNumberFormat();
  const formatOne = (value: number) => {
    const text = valueFormatter ? valueFormatter(value) : formatNumber(value);
    return unit ? `${text}${unit}` : text;
  };
  return (value: unknown) => {
    if (typeof value === 'number') return formatOne(value);
    if (
      Array.isArray(value) &&
      value.length === 2 &&
      typeof value[0] === 'number' &&
      typeof value[1] === 'number'
    ) {
      return `${formatOne(value[0])} – ${formatOne(value[1])}`;
    }
    return value == null ? '' : String(value);
  };
}

/** Writes a share from 0 to 1 as the locale writes a percentage. */
export function usePercentFormat(): (share: number) => string {
  const formatNumber = useNumberFormat();
  return share =>
    formatNumber(share, { style: 'percent', maximumFractionDigits: 1 });
}
