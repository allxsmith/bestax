import React, {
  forwardRef,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePrefixedClassNames } from '@allxsmith/bestax-bulma';
import { ChartFrame } from '../internal/ChartFrame';
import { ChartTooltip, placeTooltip } from '../internal/ChartTooltip';
import type { ChartTableData } from '../internal/ChartTable';
import { chartTokens, type ChartColor } from '../internal/colors';
import { useChartFormat } from '../internal/format';
import {
  MAP_WIDTH,
  layoutMap,
  type ChartProjection,
  type MapLayout,
  type MapPoint,
  type GeoFeature,
  type GeoFeatureCollection,
  type GeoGeometry,
} from '../internal/geo';
import { colorScale } from '../internal/grid';
import { readKey } from '../internal/keys';
import { ScaleLegend } from '../internal/ScaleLegend';
import type {
  ChartBaseProps,
  ChartRow,
  ChartSize,
  ChartValueFormatter,
} from '../types';

export type { ChartProjection, GeoFeature, GeoFeatureCollection, GeoGeometry };

/** The keys of each row of a choropleth's `data` that hold its region's value. */
export interface ChoroplethDataKey {
  /**
   * The key that holds the row's region, matched against each shape's region
   * (`shapeKey.region`) by its text, so `39` here is the shape whose id is
   * `'39'`.
   */
  region: string;
  /** The key that holds the region's value, which its color shows. */
  value: string;
}

/** The keys of each shape that hold its region and its name. */
export interface ChoroplethShapeKey {
  /**
   * The key of each shape that holds its region, the one a row of `data`
   * names: `id` for the feature's own id, or a path into it, such as
   * `properties.code`. Shapes with the same region are drawn as one region,
   * such as islands drawn as shapes of their own, and a shape with none is
   * drawn as part of the map with no value, and isn't one of its regions.
   * @defaultValue 'id'
   */
  region?: string | undefined;
  /**
   * The key of each shape that holds its name, such as `properties.name`,
   * which the tooltip, the data table and the region's accessible name use.
   * Without one, or where a shape has none, a region is named by its region
   * as the shape has it.
   */
  name?: string | undefined;
}

/** The text the chart writes itself, to translate. */
export interface ChoroplethChartLabels {
  /**
   * What the tooltip, the data table, the legend and a region's accessible
   * name say for a region with no value.
   * @defaultValue 'No data'
   */
  empty?: string | undefined;
}

/**
 * Props for the ChoroplethChart component. The helper props, the other
 * attributes and the `ref` land on its root `<figure>`.
 *
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the root `<figure>`.
 */
export interface ChoroplethChartProps extends Omit<ChartBaseProps, 'children'> {
  /**
   * The map's shapes, as a GeoJSON `FeatureCollection` your app loads
   * itself, such as a file of state or country outlines: the package ships no
   * geography. Each feature's `geometry` is its outline, in longitude and
   * latitude unless `projection` is `identity`, and `shapeKey` names the keys
   * that hold its region and its name. A TopoJSON file becomes one with
   * `topojson-client`'s `feature()`. The chart lays the map out again when
   * the `features` array changes, so keep the same one from render to
   * render, in state or memoized, rather than building it in the render.
   */
  shapes: GeoFeatureCollection;
  /**
   * The values to color the regions by: a row per region, with the keys
   * `dataKey` names for its region and its value. A region no row names, or
   * whose row's value isn't a number, is drawn in a neutral fill and called
   * empty in the tooltip and the data table. When two rows name the same
   * region, the first is used, and a row whose region no shape has is still
   * listed in the data table.
   */
  data: readonly ChartRow[];
  /**
   * The keys of each row that hold its region and its value. A key with dots
   * or brackets, such as `stats.people`, reads a nested value, as Recharts
   * does, unless a row has that key itself.
   */
  dataKey: ChoroplethDataKey;
  /**
   * The keys of each shape that hold its region, matched against the rows of
   * `data`, and its name. Without one, a shape's region is its `id`, and it's
   * named by it.
   */
  shapeKey?: ChoroplethShapeKey | undefined;
  /**
   * How the round earth is laid flat. `equalEarth` keeps each region's area
   * true, which a map colored by value wants, and `naturalEarth` and
   * `equirectangular` are other world maps. `mercator` keeps shapes true at
   * the cost of area, which grows toward the poles. These four are centered
   * on the middle of the shapes' longitudes. `albersUsa` is the United
   * States, with Alaska and Hawaii set in below, and draws nothing outside
   * them. `identity` draws coordinates that are already flat, such as
   * projected map data or regions you lay out yourself, with y running up.
   * Whichever it is, the map is fitted to the chart and keeps its proportions.
   * @defaultValue 'equalEarth'
   */
  projection?: ChartProjection | undefined;
  /**
   * How the colors run. `sequential` runs from a faint tint of `highColor`
   * at the scale's low end to `highColor` at its high end, for values that
   * run one way, such as populations. `diverging` runs from `lowColor` at the
   * low end, through the page's background at its middle, to `highColor` at
   * the high end, for values on either side of a middle, such as a change
   * from last year.
   * @defaultValue 'sequential'
   */
  colorScale?: 'sequential' | 'diverging' | undefined;
  /**
   * The color of the scale's high end: a Bulma name, which follows `Theme`
   * and dark mode, or a CSS color. The colors between are mixed from it by
   * the browser with `color-mix()`, which takes a color and not a `url()`
   * pattern.
   * @defaultValue 'primary' on a sequential scale, 'info' on a diverging one
   */
  highColor?: ChartColor | undefined;
  /**
   * The color of the scale's low end, a Bulma name or a CSS color, as
   * `highColor` takes. A sequential scale runs from this color, rather than
   * from a tint of `highColor`, when it's given.
   * @defaultValue 'danger' on a diverging scale
   */
  lowColor?: ChartColor | undefined;
  /**
   * The values at the scale's ends: `[low, high]`, or `[low, middle, high]`
   * on a diverging scale, whose middle is otherwise halfway between. A value
   * past an end takes that end's color. Without one, a sequential scale
   * spans the lowest value the map draws to the highest, and a diverging one
   * is centered on zero and reaches the value farthest from it. A row whose
   * region isn't on the map, such as a country's total beside its states,
   * doesn't stretch the scale.
   */
  domain?: [number, number] | [number, number, number] | undefined;
  /**
   * Shows a legend of the color scale: a strip of its colors with the values
   * at its ends (and its middle, on a diverging scale), and a swatch of the
   * neutral fill when a region has no value. A map with no values and no
   * `domain` has no strip, since it has no span to show. The legend is a key
   * to the colors, so screen readers skip it and read each value from the
   * data table.
   * @defaultValue true
   */
  hasLegend?: boolean;
  /**
   * Where the legend sits.
   * @defaultValue 'bottom'
   */
  legendPosition?: 'top' | 'bottom' | undefined;
  /**
   * What the regions are, such as "State". It heads the data table's first
   * column, which uses `dataKey.region` without one.
   */
  regionLabel?: string | undefined;
  /**
   * What the values are, such as "Population". It titles the legend, and
   * heads the value in the tooltip and the data table, which use
   * `dataKey.value` without one.
   */
  valueLabel?: string | undefined;
  /** The text the chart writes itself, in the tooltip, the table, the legend and the regions' names, to translate. */
  labels?: ChoroplethChartLabels | undefined;
  /**
   * Writes each value in the tooltip, the legend, the data table and the
   * regions' accessible names. Without one, values are written as
   * `useNumberFormat` writes a number, in the `LocaleProvider`'s locale.
   */
  valueFormatter?: ChartValueFormatter | undefined;
  /**
   * Shows a tooltip with the region's name and value under the pointer, or
   * on the region the keyboard is on. It stays inside the map, and wraps its
   * lines on a narrow one, but a map shorter than the tooltip, such as a
   * strip a few pixels tall, has it start at the map's top and run past its
   * bottom.
   * @defaultValue true
   */
  hasTooltip?: boolean;
  /**
   * The chart's width, in pixels or as a percentage of its container. The
   * map is as wide as this, and as tall as its shape needs at that width, up
   * to `height`. It's drawn on the server as well as in the browser.
   * @defaultValue '100%'
   */
  width?: ChartSize | undefined;
  /**
   * The most the map is tall, in pixels. Unlike the other charts' `height`,
   * which is the chart's fixed size, this is a cap: the map is as tall as
   * its shape needs at the chart's width, so the legend sits right under
   * it, and past this height it narrows to keep its proportions, centered.
   * Since a map's height follows its width, it takes no percentage.
   * @defaultValue 300
   */
  height?: number | undefined;
}

/** One region of the map, or a row of the data table. */
interface Region {
  /** The region, as its shapes and its row name it. */
  key: string;
  /** What it's called. */
  name: string;
  /** Its value, or `undefined` for none. */
  value: number | undefined;
  /** Its shapes' outline as one SVG path, or an empty string when none is drawn. */
  path: string;
  /**
   * The middle of its largest shape as drawn, in the map's units, where the
   * tooltip points for the keyboard, or `null` when none is drawn.
   */
  middle: MapPoint | null;
}

/**
 * A shape's region, or a row's, as text: a string with more than spaces in
 * it, or a finite number.
 */
const regionOf = (value: unknown) =>
  (typeof value === 'string' && value.trim() !== '') ||
  (typeof value === 'number' && Number.isFinite(value))
    ? String(value)
    : undefined;

/** The regions a map draws and lists, from its shapes and its data. */
interface MapRegions {
  /**
   * The regions in the order the data names them, the first row for each,
   * then the ones on the map it doesn't name: the data table's order. A row
   * whose region the map doesn't draw is listed, and has no path.
   */
  regions: Region[];
  /** The regions with a path, in the same order: the keyboard's. */
  drawn: Region[];
  /** The paths of the shapes that belong to no region, drawn as part of the map. */
  background: string[];
}

/** Matches a map's shapes to its data, as `MapRegions` says. */
function mapRegions({
  features,
  layout,
  data,
  dataKey,
  regionPath,
  namePath,
}: {
  features: readonly GeoFeature[];
  layout: MapLayout;
  data: readonly ChartRow[];
  dataKey: ChoroplethDataKey;
  regionPath: string;
  namePath: string | undefined;
}): MapRegions {
  // Each region's shapes, in the order they come, and the middle of the
  // largest.
  const shaped = new Map<
    string,
    { name: string; paths: string[]; middle: MapPoint | null; area: number }
  >();
  const background: string[] = [];
  features.forEach((feature, index) => {
    const path = layout.paths[index];
    const middle = layout.middles[index];
    const area = layout.areas[index];
    const key = regionOf(readKey(feature, regionPath));
    if (key === undefined) {
      if (path) background.push(path);
      return;
    }
    const region = shaped.get(key);
    if (region) {
      region.paths.push(path);
      if (middle && area > region.area) {
        region.middle = middle;
        region.area = area;
      }
      return;
    }
    const name = namePath ? regionOf(readKey(feature, namePath)) : undefined;
    shaped.set(key, { name: name ?? key, paths: [path], middle, area });
  });

  const regions: Region[] = [];
  const seen = new Set<string>();
  const add = (key: string, value: number | undefined) => {
    seen.add(key);
    const shape = shaped.get(key);
    regions.push({
      key,
      name: shape?.name ?? key,
      value,
      path: shape ? shape.paths.join('') : '',
      middle: shape?.middle ?? null,
    });
  };
  for (const row of data) {
    const key = regionOf(readKey(row, dataKey.region));
    if (key === undefined || seen.has(key)) continue;
    const raw = readKey(row, dataKey.value);
    add(key, typeof raw === 'number' && Number.isFinite(raw) ? raw : undefined);
  }
  // A region the data leaves out is listed only where the map draws it, so
  // a shape the projection leaves off, such as an island off `albersUsa`,
  // isn't a row of no data for a region no one can see.
  for (const [key, shape] of shaped) {
    if (!seen.has(key) && shape.paths.some(Boolean)) add(key, undefined);
  }
  return {
    regions,
    drawn: regions.filter(region => region.path),
    background,
  };
}

/** `useLayoutEffect` in the browser, which places the tooltip before it paints. */
const useBrowserLayoutEffect =
  typeof document === 'undefined' ? useEffect : useLayoutEffect;

/** A size as CSS: pixels for a number, or the percentage as written. */
const cssSize = (size: ChartSize) =>
  typeof size === 'number' ? `${size}px` : size;

/**
 * The `ChoroplethChart` component draws a map whose regions are colored by value, such as population by state, from the GeoJSON shapes your app passes in.
 *
 * Recharts draws no maps, so the chart draws its own: `d3-geo` lays the
 * shapes flat, and the regions are colored on a sequential or diverging scale
 * mixed from Bulma colors, so they follow `Theme` and dark mode, with a
 * legend of the scale, a tooltip in a Bulma box, and a data table that screen
 * readers read. Each region is named by its name and its value, and the
 * arrow keys move from region to region.
 *
 * @function
 * @param {ChoroplethChartProps} props - Props for the ChoroplethChart component.
 * @param {React.Ref<HTMLElement>} ref - Forwarded ref to the root `<figure>`.
 * @returns {JSX.Element} The rendered chart.
 *
 * @example
 * <ChoroplethChart
 *   label="Population by state"
 *   shapes={states}
 *   shapeKey={{ region: 'properties.name', name: 'properties.name' }}
 *   projection="albersUsa"
 *   data={[
 *     { state: 'Ohio', people: 11.8e6 },
 *     { state: 'Iowa', people: 3.2e6 },
 *   ]}
 *   dataKey={{ region: 'state', value: 'people' }}
 *   valueLabel="Population"
 * />
 */
export const ChoroplethChart = forwardRef<HTMLElement, ChoroplethChartProps>(
  (
    {
      shapes,
      data,
      dataKey,
      shapeKey,
      projection = 'equalEarth',
      colorScale: scaleType = 'sequential',
      highColor,
      lowColor,
      domain,
      hasLegend = true,
      legendPosition = 'bottom',
      regionLabel,
      valueLabel,
      labels,
      hasTooltip = true,
      valueFormatter,
      unit,
      width = '100%',
      height = 300,
      label,
      description,
      ...rest
    },
    ref
  ) => {
    const format = useChartFormat(valueFormatter, unit);
    const mapClass = usePrefixedClassNames('chart-map', 'is-relative');
    const svgClass = usePrefixedClassNames('is-block');
    const regionClass = usePrefixedClassNames('chart-region');
    const emptyText = labels?.empty ?? 'No data';
    const regionHeader = regionLabel ?? dataKey.region;
    const valueHeader = valueLabel ?? dataKey.value;
    const regionPath = shapeKey?.region ?? 'id';
    const namePath = shapeKey?.name;

    // The shapes laid flat, which only the shapes and the projection change.
    const features = shapes.features;
    const layout = useMemo(
      () =>
        layoutMap(
          features.map(feature => feature?.geometry ?? null),
          projection
        ),
      [features, projection]
    );

    // The regions, which a pointer or a key that moves the ring leaves be.
    const { regions, drawn, background } = useMemo(
      () =>
        mapRegions({
          features,
          layout,
          data,
          dataKey,
          regionPath,
          namePath,
        }),
      // The keys by their text, so a `dataKey` written inline keeps them.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [
        features,
        layout,
        data,
        dataKey.region,
        dataKey.value,
        regionPath,
        namePath,
      ]
    );

    const scale = colorScale({
      type: scaleType,
      domain,
      values: drawn.flatMap(region =>
        region.value === undefined ? [] : [region.value]
      ),
      highColor,
      lowColor,
    });
    const fillOf = (region: Region) =>
      region.value === undefined
        ? chartTokens.grid
        : scale.colorOf(region.value);
    const writeValue = (region: Region) =>
      region.value === undefined ? emptyText : format(region.value);

    // The region under the pointer, and the one the keyboard is on, each by
    // its key, so a change to the data's order keeps them. The keyboard's
    // is ringed from a focus that wasn't a click, and keeps its ring while
    // the pointer rings another, whose tooltip shows instead. Escape hides
    // the tooltip until the pointer or the keyboard moves to another region.
    const [hoveredKey, setHoveredKey] = useState<string | null>(null);
    const [cursorKey, setCursorKey] = useState<string | null>(null);
    const [keyboard, setKeyboard] = useState(false);
    // The region the tooltip was on when Escape hid it. It stays hidden until
    // the pointer or the keyboard reaches another region, and coming back to
    // this one, or leaving the map, doesn't bring it back.
    const [dismissedKey, setDismissedKey] = useState<string | null>(null);
    const reach = (key: string) => {
      if (key !== dismissedKey) setDismissedKey(null);
    };
    const pressedRef = useRef(false);
    // Where the pointer is in the map, which moves the tooltip without
    // drawing the map again.
    const pointerRef = useRef<{ x: number; y: number } | null>(null);
    const mapRef = useRef<HTMLDivElement>(null);
    const tipRef = useRef<HTMLDivElement>(null);
    const regionsRef = useRef<(SVGPathElement | null)[]>([]);
    const count = drawn.length;
    const indexOf = (key: string | null) =>
      key === null ? -1 : drawn.findIndex(region => region.key === key);
    const hoveredAt = indexOf(hoveredKey);
    const cursorAt = indexOf(cursorKey);
    const tabStop = Math.max(cursorAt, 0);
    const hoveredRegion = hoveredAt < 0 ? null : hoveredAt;
    const keyRegion = keyboard && cursorAt >= 0 ? cursorAt : null;
    const pointed = hoveredRegion ?? keyRegion;
    const shown = hasTooltip && dismissedKey === null ? pointed : null;
    // The keyboard's ring is its focus indicator, so the pointer's is drawn
    // beside it rather than in its place, and under it, where they meet.
    const ringed = [...new Set([hoveredRegion, keyRegion])].flatMap(at =>
      at === null ? [] : [drawn[at]]
    );

    // Places the tooltip inside the chart: by the pointer, or by the middle
    // of the region the keyboard is on.
    const placeTip = () => {
      const tip = tipRef.current;
      const map = mapRef.current;
      if (!tip || !map || shown === null) return;
      const width = map.clientWidth;
      const height = map.clientHeight;
      let anchor = shown === hoveredRegion ? pointerRef.current : null;
      const middle = drawn[shown].middle;
      const box = layout.box;
      if (!anchor && middle && box) {
        // The map's units to the chart's pixels, as the SVG's viewBox fits
        // the map in, centered.
        const scale = Math.min(width / box.width, height / box.height);
        anchor = {
          x: (width - box.width * scale) / 2 + (middle.x - box.x) * scale,
          y: (height - box.height * scale) / 2 + (middle.y - box.y) * scale,
        };
      }
      const { x, y } = placeTooltip(
        anchor ?? { x: 0, y: 0 },
        { width: tip.offsetWidth, height: tip.offsetHeight },
        { width, height }
      );
      tip.style.transform = `translate(${x}px, ${y}px)`;
    };
    useBrowserLayoutEffect(placeTip);

    // Escape hides the tooltip wherever focus is, as the other charts'
    // tooltips do, so one the pointer opened goes too. It's taken only
    // while it hides something, and not after something else has taken it,
    // so the next Escape still reaches what's around the chart, such as a
    // Modal, which hears it on `window`, after `document`.
    const tipKey = shown === null ? null : drawn[shown].key;
    useEffect(() => {
      if (tipKey === null) return undefined;
      const onEscape = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        event.preventDefault();
        setDismissedKey(tipKey);
      };
      document.addEventListener('keydown', onEscape);
      return () => document.removeEventListener('keydown', onEscape);
    }, [tipKey]);

    // A move over the region the tooltip is already for only moves the
    // tooltip; one onto another region draws the chart again.
    const hover = (
      index: number | null,
      event?: React.MouseEvent<SVGPathElement>
    ) => {
      const box = mapRef.current?.getBoundingClientRect();
      pointerRef.current =
        event && box
          ? { x: event.clientX - box.left, y: event.clientY - box.top }
          : null;
      const key = index === null ? null : drawn[index].key;
      if (key === hoveredKey) {
        placeTip();
        return;
      }
      setHoveredKey(key);
      if (key !== null) reach(key);
    };

    // The arrow keys move to the next region or the one before, in the data
    // table's order, and stop at its ends; Home and End go to the first and
    // the last. They go on from the region under the pointer, when there is
    // one.
    const onKeyDown = (event: React.KeyboardEvent<SVGSVGElement>) => {
      // A key is the keyboard, whatever a press released off the map left.
      pressedRef.current = false;
      if (event.altKey || event.metaKey || event.ctrlKey || count === 0) {
        return;
      }
      const from = hoveredRegion ?? tabStop;
      let next: number;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        next = from + 1;
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        next = from - 1;
      } else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = count - 1;
      else return;
      event.preventDefault();
      next = Math.min(Math.max(next, 0), count - 1);
      setCursorKey(drawn[next].key);
      setHoveredKey(null);
      setKeyboard(true);
      reach(drawn[next].key);
      regionsRef.current[next]?.focus();
    };

    const table: ChartTableData = {
      columns: [regionHeader, valueHeader],
      rows: regions.map(region => ({
        header: region.name,
        cells: [writeValue(region)],
      })),
    };

    const legend = hasLegend ? (
      <ScaleLegend
        scale={scale}
        format={format}
        title={valueLabel}
        empty={
          drawn.some(region => region.value === undefined)
            ? { label: emptyText, fill: chartTokens.grid }
            : undefined
        }
        position={legendPosition}
      />
    ) : null;

    const box = layout.box;
    const tip = shown === null ? null : drawn[shown];

    return (
      <ChartFrame
        ref={ref}
        label={label}
        description={description}
        table={table}
        legend={legend ? { content: legend, position: legendPosition } : null}
        {...rest}
      >
        {surface => (
          <div
            ref={mapRef}
            className={mapClass}
            // As wide as the caller says, and as tall as the map's shape
            // needs at that width, up to `height`, past which the map narrows,
            // centered: sizes that come from the caller and the shapes, so no
            // class can give them. A map whose shapes haven't come yet holds
            // the place of one twice as wide as it's tall.
            style={{
              width: cssSize(width),
              aspectRatio: box
                ? `${box.width} / ${box.height}`
                : `${MAP_WIDTH} / ${MAP_WIDTH / 2}`,
              maxHeight: height,
            }}
          >
            <svg
              {...surface}
              className={svgClass}
              role="group"
              width="100%"
              height="100%"
              // Bulma sizes every `svg` `auto`, which outranks the attributes.
              style={{ width: '100%', height: '100%' }}
              viewBox={
                box ? `${box.x} ${box.y} ${box.width} ${box.height}` : undefined
              }
              preserveAspectRatio="xMidYMid meet"
              // The server and the browser each lay the map out, with their
              // own sines and cosines, which can round a point a tenth of a
              // unit apart. The server's map stands, so React needn't say.
              suppressHydrationWarning
              // Lets the borders and the ring at the map's edges show whole.
              overflow="visible"
              onKeyDown={onKeyDown}
              onMouseDown={event => {
                pressedRef.current = Boolean(
                  (event.target as Element).closest('path[tabindex]')
                );
              }}
              onMouseUp={() => {
                pressedRef.current = false;
              }}
              onMouseLeave={() => hover(null)}
              onBlur={event => {
                if (
                  event.relatedTarget instanceof Node &&
                  event.currentTarget.contains(event.relatedTarget)
                ) {
                  return;
                }
                setKeyboard(false);
                // A press released off the map never cleared it.
                pressedRef.current = false;
              }}
            >
              {background.length > 0 ? (
                <path
                  d={background.join('')}
                  suppressHydrationWarning
                  fill={chartTokens.grid}
                  stroke={chartTokens.stroke}
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                  aria-hidden="true"
                />
              ) : null}
              {drawn.map((region, index) => (
                <path
                  key={region.key}
                  ref={element => {
                    regionsRef.current[index] = element;
                  }}
                  className={regionClass}
                  d={region.path}
                  suppressHydrationWarning
                  fill={fillOf(region)}
                  stroke={chartTokens.stroke}
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                  role="img"
                  aria-label={`${region.name}: ${writeValue(region)}`}
                  // One region is the map's tab stop, and the arrow keys move
                  // from it; the chart draws its own ring.
                  tabIndex={index === tabStop ? 0 : -1}
                  style={{ outline: 'none' }}
                  onFocus={() => {
                    const fromKeyboard = !pressedRef.current;
                    pressedRef.current = false;
                    setCursorKey(region.key);
                    reach(region.key);
                    setKeyboard(fromKeyboard);
                    // Tab hands the map to the keyboard, from a region the
                    // pointer may be resting on.
                    if (fromKeyboard) setHoveredKey(null);
                  }}
                  onMouseMove={event => hover(index, event)}
                  onMouseLeave={() => hover(null)}
                />
              ))}
              {ringed.map(ring => (
                // Two rings, dark and light in either scheme, so one shows on
                // any fill, drawn above the regions around it.
                <g
                  key={ring.key}
                  pointerEvents="none"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d={ring.path}
                    stroke={chartTokens.label}
                    strokeWidth={4}
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d={ring.path}
                    stroke={chartTokens.stroke}
                    strokeWidth={1.5}
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              ))}
            </svg>
            {tip ? (
              <div
                ref={tipRef}
                // Placed from where the pointer or the region is, measured
                // as the chart draws, as Recharts places its own.
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  maxWidth: '100%',
                  overflowWrap: 'anywhere',
                  pointerEvents: 'none',
                }}
              >
                <ChartTooltip
                  title={tip.name}
                  rows={[
                    {
                      key: 'value',
                      name: valueHeader,
                      value: writeValue(tip),
                      color: tip.value === undefined ? undefined : fillOf(tip),
                    },
                  ]}
                />
              </div>
            ) : null}
          </div>
        )}
      </ChartFrame>
    );
  }
);
ChoroplethChart.displayName = 'ChoroplethChart';
