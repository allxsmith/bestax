import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import {
  usePlotArea,
  useXAxisDomain,
  useXAxisScale,
  useYAxisDomain,
  useYAxisScale,
} from 'recharts';

/** The parts of a Recharts series' props that say how it animates. */
interface AnimationProps {
  isAnimationActive?: boolean | 'auto' | undefined;
  onAnimationStart?: (() => void) | undefined;
  onAnimationEnd?: (() => void) | undefined;
}

/**
 * How deep the comparison reads. A chart's props nest a few levels; rows that
 * point at each other, such as a child that holds its parent, never end.
 */
const MAX_DEPTH = 12;

const isPlain = (value: object) => {
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

const isElement = (value: object) => '$$typeof' in value;

/**
 * Whether two values are the same, whatever arrays and plain objects hold
 * them. What it can't read counts as different: a class instance, which can
 * keep its value out of sight, and anything nested past `MAX_DEPTH`.
 *
 * `loose` counts two functions, or two React elements, as the same. A parent
 * writes new ones in a chart's props each time it renders.
 */
export function sameValues(
  a: unknown,
  b: unknown,
  loose = false,
  depth = 0
): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a === 'function' && typeof b === 'function') return loose;
  if (
    typeof a !== 'object' ||
    typeof b !== 'object' ||
    a === null ||
    b === null ||
    depth === MAX_DEPTH
  )
    return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    // Not `every`, which skips the holes of a sparse array.
    for (let i = 0; i < a.length; i++)
      if (!sameValues(a[i], b[i], loose, depth + 1)) return false;
    return true;
  }
  if (a instanceof Date && b instanceof Date)
    return Object.is(a.getTime(), b.getTime());
  if (isElement(a) && isElement(b)) return loose;
  if (!isPlain(a) || !isPlain(b)) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every(
      key =>
        Object.prototype.hasOwnProperty.call(b, key) &&
        sameValues(
          (a as Record<string, unknown>)[key],
          (b as Record<string, unknown>)[key],
          loose,
          depth + 1
        )
    )
  );
}

type Callbacks = Required<
  Pick<AnimationProps, 'onAnimationStart' | 'onAnimationEnd'>
>;

/** What a chart last drew, and which of its series have finished animating. */
class Drawing {
  private rows: unknown;
  private layout: unknown;
  private readonly finished = new Set<string>();
  private readonly callbacks = new Map<string, Callbacks>();
  private readonly callers = new Map<string, AnimationProps | undefined>();

  holds(rows: unknown, layout: unknown) {
    return sameValues(this.rows, rows) && sameValues(this.layout, layout, true);
  }

  /** Keeps what was drawn. New values have an animation to finish again. */
  commit(rows: unknown, layout: unknown, isSame: boolean) {
    if (!isSame) this.finished.clear();
    this.rows = rows;
    this.layout = layout;
  }

  isFinished(series: string) {
    return this.finished.has(series);
  }

  /** Lets every series animate again, and says whether any had finished. */
  release() {
    const had = this.finished.size > 0;
    this.finished.clear();
    return had;
  }

  /**
   * The one pair of callbacks a series gets for as long as the chart is
   * mounted, since Recharts starts an animation again when one changes. They
   * call the caller's latest. Recharts also animates for reasons of its own,
   * so a series that starts again hasn't finished.
   */
  callbacksOf(series: string, caller: AnimationProps | undefined) {
    this.callers.set(series, caller);
    let callbacks = this.callbacks.get(series);
    if (!callbacks) {
      callbacks = {
        onAnimationStart: () => {
          this.finished.delete(series);
          this.callers.get(series)?.onAnimationStart?.();
        },
        onAnimationEnd: () => {
          this.finished.add(series);
          this.callers.get(series)?.onAnimationEnd?.();
        },
      };
      this.callbacks.set(series, callbacks);
    }
    return callbacks;
  }
}

/** `useLayoutEffect` in the browser, which runs before it paints. */
const useBeforePaint =
  typeof document === 'undefined' ? useEffect : useLayoutEffect;

/**
 * An axis as what it does to the values it places: its domain, and where the
 * ends and the middle of it fall, since a scale is a new function each time.
 */
const axisPlace = (
  domain: ReadonlyArray<unknown> | undefined,
  scale: ((value: never) => number | undefined) | undefined
) => {
  if (!domain || !scale) return null;
  const ends = [domain[0], domain[domain.length - 1]];
  const [from, to] = ends;
  const values =
    typeof from === 'number' && typeof to === 'number'
      ? [from, (from + to) / 2, to]
      : ends;
  return [domain, values.map(value => scale(value as never))];
};

/**
 * Calls `onChange` when the chart it's drawn in moves its plot or rescales an
 * axis. Many things can: the container's size, a reference line, a band, a
 * brush, or a `domain` function that answers differently.
 */
function PlotWatch({ onChange }: { onChange: () => void }) {
  const plot = usePlotArea();
  const x = axisPlace(useXAxisDomain(), useXAxisScale());
  const y = axisPlace(useYAxisDomain(), useYAxisScale());
  const right = axisPlace(useYAxisDomain('right'), useYAxisScale('right'));
  const place = plot && [plot.x, plot.y, plot.width, plot.height, x, y, right];
  const lastRef = useRef(place);
  useBeforePaint(() => {
    if (lastRef.current && !sameValues(lastRef.current, place)) onChange();
    lastRef.current = place;
  });
  return null;
}

/**
 * Keeps a chart from animating again when its parent renders with the same
 * values. Recharts animates a series whenever its input is a new object, and
 * hides the series' labels until the animation ends, so a parent that renders
 * on a timer would have them blink.
 *
 * `rows` is the data, which has to match exactly. `layout` holds the props
 * that place the series, where new functions and elements count as the same.
 * `animate` gives a series the props to spread after the caller's own, which
 * it takes too: a caller's `isAnimationActive` stands. `watch` goes inside
 * the Recharts chart: a series that isn't animating doesn't keep the places it
 * is drawn at, so once the plot or an axis changed, the next animation would
 * start from the old ones. It lets the series animate to the new places
 * instead, as Recharts does.
 *
 * A series animates until Recharts says its animation ended, and not before:
 * one told to stop partway never says so, and would keep its labels hidden.
 * Recharts' `Scatter` calls no `onAnimationEnd`, so `ScatterChart`, which
 * draws no labels of its own, goes without this.
 */
export function useSteadyAnimation(rows: unknown, layout: unknown) {
  const [drawing] = useState(() => new Drawing());
  const [, render] = useReducer((count: number) => count + 1, 0);
  const [release] = useState(() => () => {
    if (drawing.release()) render();
  });
  // Read once a render, since the data can be long.
  const isSame = drawing.holds(rows, layout);
  useEffect(() => {
    drawing.commit(rows, layout, isSame);
  });
  return {
    animate: (series: string, caller?: AnimationProps) => ({
      isAnimationActive:
        caller?.isAnimationActive ??
        (isSame && drawing.isFinished(series) ? false : undefined),
      ...drawing.callbacksOf(series, caller),
    }),
    watch: <PlotWatch onChange={release} />,
  };
}
