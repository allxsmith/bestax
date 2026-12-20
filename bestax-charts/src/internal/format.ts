import { useNumberFormat } from '@allxsmith/bestax-bulma';

/** Writes a value for the axes, the tooltip, the labels and the data table. */
export type ChartValueFormatter = (value: number) => string;

/** A formatter that writes any value a chart may meet in its data. */
export type ChartFormat = (value: unknown) => string;

/**
 * How a chart writes its values: with `valueFormatter` when one is given,
 * otherwise as `useNumberFormat` writes a number, which follows the
 * `LocaleProvider`'s locale, and then `unit`. A value that isn't a number,
 * such as a gap in the data, is written as text, or as nothing for `null` and
 * `undefined`.
 */
export function useChartFormat(
  valueFormatter: ChartValueFormatter | undefined,
  unit: string | undefined
): ChartFormat {
  const formatNumber = useNumberFormat();
  return (value: unknown) => {
    if (typeof value !== 'number') return value == null ? '' : String(value);
    const text = valueFormatter ? valueFormatter(value) : formatNumber(value);
    return unit ? `${text}${unit}` : text;
  };
}

/** Writes a share from 0 to 1 as the locale writes a percentage. */
export function usePercentFormat(): (share: number) => string {
  const formatNumber = useNumberFormat();
  return share =>
    formatNumber(share, { style: 'percent', maximumFractionDigits: 1 });
}
