// Where the labels of a chart's marks go, so none runs past the chart's edge
// or over the one before it.
import { useEffect, useState } from 'react';

export interface Mark {
  time: string;
  label: string;
}

export interface PlacedMark {
  time: string;
  /** Left out where there's no room to write it. */
  label?: string;
  side: 'before' | 'after';
}

/** About how wide a label's letters are, and the gap between it and its line. */
const LETTER = 6.8;
const GAP = 5;
/** About how wide the value axis is. */
const AXIS = 45;

/** An element's width, kept up as it changes: 0 until it's drawn. */
export function useWidth() {
  const [node, ref] = useState<HTMLElement | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!node) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width)
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return [ref, width] as const;
}

/** Whether a moment is in the last part of the range, near the chart's end. */
const isLate = (index: number, count: number) => index > count * 0.6;

/**
 * Marks with the side of its line each label goes on: after it, or before it
 * late in the range, where the chart's edge would cut it. A label that would
 * run over the one before it takes the other side, or is left out where that
 * has no room either.
 */
export function placeMarks(
  marks: readonly Mark[],
  times: readonly string[],
  width: number,
  marginRight: number
): PlacedMark[] {
  const plot = width - AXIS - marginRight;
  let taken = 0;
  return marks
    .map(mark => ({ ...mark, index: times.indexOf(mark.time) }))
    .sort((a, b) => a.index - b.index)
    .map(({ time, label, index }) => {
      const sides = isLate(index, times.length)
        ? (['before', 'after'] as const)
        : (['after', 'before'] as const);
      if (width === 0) return { time, label, side: sides[0] };
      const at = (index / Math.max(times.length - 1, 1)) * plot;
      const long = GAP + label.length * LETTER;
      const side = sides.find(where =>
        where === 'before'
          ? at - long >= taken
          : at >= taken && at + long <= plot + marginRight
      );
      if (!side) return { time, side: sides[0] };
      taken = side === 'before' ? at : at + long;
      return { time, label, side };
    });
}
