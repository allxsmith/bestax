// INTERNAL: deliberately not exported from src/index.ts.
import React, { useRef } from 'react';
import { useClientLayoutEffect } from '../helpers/useClientLayoutEffect';
import { useScrollRegion } from '../helpers/useScrollRegion';
import type { EventCalendarView } from './eventCalendarLayout';

interface TimeViewportProps {
  view: EventCalendarView;
  /** Names the region while it scrolls. */
  label: string;
  maxHeight: number | string;
  /** How far down the hours to open, from 0 to 1, or `null` for the top. */
  openAt: number | null;
  className: string;
  loading: boolean;
  children: React.ReactNode;
}

/** The hours, the all-day row above them and, in the week view, the day heads above that. */
const rowsOf = (viewport: HTMLElement) => {
  const [hours, allDay, heads] = (
    Array.from(viewport.children) as HTMLElement[]
  ).reverse();
  return { hours, allDay, heads: heads as HTMLElement | undefined };
};

/** The week and day views under a `maxHeight`: the element that scrolls. */
export function TimeViewport({
  view,
  label,
  maxHeight,
  openAt,
  className,
  loading,
  children,
}: TimeViewportProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { props: region, measured } = useScrollRegion<HTMLDivElement>({
    orientation: 'vertical',
    ref,
    'aria-label': label,
  });

  // What the sticky rows cover, for the stylesheet to place the second under
  // the first and to keep what takes focus clear of both. It's written
  // straight to the element, so it's there before focus can move. An all-day
  // row that would take the two past half of the height isn't kept in view.
  // Whether it is changes no height read here, so the answer can't flip
  // itself.
  //
  // A row that scrolls away puts its height above the hours, and one that's
  // kept doesn't, so when that height changes the scroll position changes
  // with it and the reader stays at the same hour. At the top, or in the row
  // itself, there's no hour to keep.
  const aboveRef = useRef(0);
  useClientLayoutEffect(() => {
    const el = ref.current!;
    const { allDay, heads } = rowsOf(el);
    const measure = () => {
      const headsSize = heads?.offsetHeight ?? 0;
      const both = headsSize + allDay.offsetHeight;
      const keeps = both <= el.clientHeight / 2;
      el.toggleAttribute('data-all-day-scrolls', !keeps);
      el.style.setProperty('--event-calendar-heads-size', `${headsSize}px`);
      el.style.setProperty(
        '--event-calendar-stuck-size',
        `${keeps ? both : headsSize}px`
      );
      const above = keeps ? 0 : allDay.offsetHeight;
      if (el.scrollTop > 0 && el.scrollTop >= aboveRef.current) {
        el.scrollTop += above - aboveRef.current;
      }
      aboveRef.current = above;
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const resizes = new ResizeObserver(measure);
    for (const box of [el, allDay, heads]) if (box) resizes.observe(box);
    return () => resizes.disconnect();
  }, [view]);

  // Opens at the time asked for, once for each view, and not before there's
  // something to scroll: a calendar in a hidden panel has no height yet.
  const openedRef = useRef<EventCalendarView | null>(null);
  const overflowing = !!measured?.overflowing;
  useClientLayoutEffect(() => {
    const el = ref.current!;
    if (openedRef.current === view) return;
    if (el.scrollHeight <= el.clientHeight) return;
    openedRef.current = view;
    if (openAt === null) return;
    el.scrollTop =
      aboveRef.current + Math.floor(openAt * rowsOf(el).hours.offsetHeight);
  }, [view, overflowing, openAt]);

  return (
    <div
      className={className}
      style={{ maxHeight }}
      aria-busy={loading || undefined}
      data-view
      {...region}
      // Where focus lands from a "more" button when no slot takes it.
      tabIndex={region.tabIndex ?? -1}
    >
      {children}
    </div>
  );
}
