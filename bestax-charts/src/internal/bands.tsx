import { useState } from 'react';
import { Area, type AreaProps } from 'recharts';
import { readKey } from './keys';
import type { ChartCurveType } from './lines';
import type { CartesianChartSeries, ChartBand, ChartRow } from '../types';

/**
 * How opaque a band's fill is. Faint, so the series line reads over it, and
 * so two bands around one series, such as a 50% range inside a 90% one, are
 * told apart where they overlap.
 */
export const BAND_FILL_OPACITY = 0.2;

/** How thick the edge along each of a band's bounds is, in pixels. */
const BAND_EDGE_WIDTH = 1;

/** What the data table heads a band's column of lower bounds. */
export const bandLowerLabel = (band: ChartBand) =>
  band.lowerLabel ?? band.lower;

/** What the data table heads a band's column of upper bounds. */
export const bandUpperLabel = (band: ChartBand) =>
  band.upperLabel ?? band.upper;

/** What the tooltip calls a band. */
export const bandLabel = (band: ChartBand) =>
  band.label ?? `${bandLowerLabel(band)}–${bandUpperLabel(band)}`;

/** The bands around `item`, in the order the chart's `bands` give them. */
export const bandsOf = (item: CartesianChartSeries, bands: ChartBand[]) =>
  bands.filter(band => band.series === item.name);

/** Whether a bound is a value the band can be drawn to. */
const isValue = (value: unknown) => value !== null && value !== undefined;

/** The bounds of a band in a row, both present, or nothing. */
export const bandBounds = (
  row: ChartRow,
  { lower, upper }: Pick<ChartBand, 'lower' | 'upper'>
) => {
  const low = readKey(row, lower);
  const high = readKey(row, upper);
  return isValue(low) && isValue(high) ? { low, high } : null;
};

/** Reads a band's bounds from a row for Recharts. */
export type BandRange = (row: ChartRow) => [unknown, unknown] | null;

/**
 * A chart's reader of each band's bounds, as the pair Recharts draws a range
 * area from, or nothing where either is missing, so the band has a gap there
 * as a series does. It keeps one function per pair of keys for as long as the
 * chart is mounted, so a band hands Recharts the same one on every render.
 */
export function useBandRanges(): (band: ChartBand) => BandRange {
  const [ranges] = useState(() => new Map<string, BandRange>());
  return ({ lower, upper }) => {
    const id = JSON.stringify([lower, upper]);
    let range = ranges.get(id);
    if (!range) {
      range = row => {
        const bounds = bandBounds(row, { lower, upper });
        return bounds ? [bounds.low, bounds.high] : null;
      };
      ranges.set(id, range);
    }
    return range;
  };
}

/** The options `bandAreas` draws from. */
export interface BandAreasOptions<S extends CartesianChartSeries> {
  /** The series the chart draws, each with its bands drawn around it. */
  series: S[];
  /** The series' CSS colors, in the same order. */
  colors: string[];
  /** The bands to draw. */
  bands: ChartBand[];
  /** Reads a band's bounds from a row: the chart's `useBandRanges`. */
  rangeOf: (band: ChartBand) => BandRange;
  /** The names of the hidden series, whose bands hide with them. */
  hidden: string[];
  /** How a band's edges run between its points: its series' curve. */
  curveOf: (item: S) => ChartCurveType;
  /** The value axis a band is drawn against: its series'. */
  axisOf: (item: S) => 'right' | undefined;
  connectNulls: boolean;
  /** Props passed to every band's Recharts `Area`, after these. */
  bandProps: Partial<Omit<AreaProps<ChartRow, unknown>, 'ref'>> | undefined;
}

/**
 * A Recharts range `Area` per band: its series' color, faint, with a thin
 * edge along each bound. The edges keep a band's extent plain where its fill
 * hardly shows, such as on the dark page forced colors can bring, since an
 * svg keeps its own colors there.
 */
export function bandAreas<S extends CartesianChartSeries>({
  series,
  colors,
  bands,
  rangeOf,
  hidden,
  curveOf,
  axisOf,
  connectNulls,
  bandProps,
}: BandAreasOptions<S>) {
  return series.flatMap((item, index) =>
    bandsOf(item, bands).map((band, place) => (
      <Area
        // Series names are unique, so this is among the chart's elements.
        key={`${item.name}\u0000band-${place}`}
        dataKey={rangeOf(band)}
        name={bandLabel(band)}
        type={curveOf(item)}
        stroke={colors[index]}
        strokeWidth={BAND_EDGE_WIDTH}
        fill={colors[index]}
        fillOpacity={BAND_FILL_OPACITY}
        dot={false}
        activeDot={false}
        connectNulls={connectNulls}
        yAxisId={axisOf(item)}
        hide={hidden.includes(item.name)}
        {...bandProps}
      />
    ))
  );
}
