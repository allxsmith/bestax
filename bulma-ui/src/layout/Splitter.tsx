import React, {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { classNames, usePrefixedClassNames } from '../helpers/classNames';
import {
  useBulmaClasses,
  BulmaClassesProps,
  validColors,
} from '../helpers/useBulmaClasses';
import { flattenChildren } from '../helpers/flattenChildren';
import { withSubComponents } from '../helpers/withSubComponents';
import { isElementOf } from '../helpers/elementType';
import { useClientLayoutEffect } from '../helpers/useClientLayoutEffect';
import { warnOnce } from '../helpers/devWarnings';
import { remPxOf } from '../helpers/cssLength';
import { ResizeHandle } from '../helpers/resizeHandle';
import {
  defaultSizes,
  EPS,
  fitSizes,
  limitToPercent,
  PaneBounds,
  primaryOf,
  primaryRange,
  resizePair,
  sameSizes,
  SplitterLimit,
} from '../helpers/splitterLayout';

/** The way the panes run: side by side, or one above the other. */
export type SplitterOrientation = 'horizontal' | 'vertical';

/**
 * The names a Splitter gives the buttons `stepButtons` shows. Each function
 * gets the `label` of the pane the handle speaks for, or `labels.pane` for a
 * pane with none, and is English unless you give your own; a function that
 * returns an empty string keeps the English. The collapse button is named by
 * the pane's `label`, or `labels.pane`, alone.
 */
export interface SplitterLabels {
  /**
   * The name of the button that makes the pane smaller.
   * @defaultValue (pane) => 'Shrink ' + pane
   */
  shrink?: (pane: string) => string;
  /**
   * The name of the button that makes the pane larger.
   * @defaultValue (pane) => 'Grow ' + pane
   */
  grow?: (pane: string) => string;
  /**
   * What the buttons call a pane that has no `label`, in its place, so none
   * of them is nameless. `shrink` and `grow` get it too, so translate it
   * along with them. Its handle has no name then, since a handle is named
   * only by its pane's `label`, so give each pane one where you can.
   * @defaultValue 'pane'
   */
  pane?: string;
}

/**
 * Props for Splitter.Pane, one of the panes. The helper props, the other
 * attributes and the `ref` land on its `<div>`.
 *
 * @extraProp {React.Ref<HTMLDivElement>} [ref] - Ref forwarded to the pane's `<div>`.
 * @extraProp {string} [id] - The pane's id, which its handle's `aria-controls` points at. The splitter makes one when there's none.
 */
export interface SplitterPaneProps
  extends
    Omit<React.HTMLAttributes<HTMLDivElement>, 'color'>,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /** Additional CSS classes to apply. */
  className?: string | undefined;
  /**
   * What the pane is, such as "Files". It names the handle that speaks for
   * this pane, which is announced as "Files, separator, 25". That's the
   * handle after it, or the one before it when only this pane, of the two
   * beside that handle, can collapse. A development build warns when a
   * handle's pane has none.
   */
  label?: string | undefined;
  /**
   * Its starting size, in percent of the room the panes share. Panes without
   * one share what's left equally, and a total over 100 is scaled down.
   */
  defaultSize?: number;
  /**
   * The smallest it can be dragged: a percentage, or a CSS length in `px` or
   * `rem` such as `"12rem"`. A length applies once the splitter has measured
   * itself in the browser, so the server renders the default size.
   */
  minSize?: SplitterLimit;
  /** The largest it can be dragged, in the same units as `minSize`. */
  maxSize?: SplitterLimit;
  /**
   * Lets it collapse: dragging it below half its `minSize` shuts it, and
   * Enter on its handle shuts it and brings it back at the size it had. It
   * collapses only when the pane across its handle can take its room within
   * that pane's `maxSize`, since a handle moves only the two panes beside it.
   * A collapsed pane stays mounted, hidden, so it keeps its state.
   */
  collapsible?: boolean;
  /**
   * Whether it's collapsed, for a `collapsible` pane. With it, the state is
   * yours: a drag, a key or a double-click that would collapse it or bring
   * it back calls `onCollapsedChange` and leaves it as it is, and it changes
   * when `collapsed` does.
   */
  collapsed?: boolean;
  /** Whether a `collapsible` pane starts collapsed. */
  defaultCollapsed?: boolean;
  /**
   * Called when a drag, a key or a double-click collapses it or brings it
   * back, or, with `collapsed`, would. Not called for a change you made with
   * `collapsed`.
   */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** What's in it. Content that scrolls belongs in a `ScrollArea`, so a keyboard can reach it. */
  children?: React.ReactNode;
  /** Text color helper. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Background color helper. */
  bgColor?: (typeof validColors)[number] | 'inherit' | 'current';
}

/**
 * Props for the Splitter component. The helper props, the other attributes
 * and the `ref` land on the root `<div>`.
 *
 * @extraProp {React.Ref<HTMLDivElement>} [ref] - Ref forwarded to the root `<div>`.
 */
export interface SplitterProps
  extends
    Omit<React.HTMLAttributes<HTMLDivElement>, 'color'>,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /** Additional CSS classes to apply. */
  className?: string | undefined;
  /**
   * `Splitter.Pane`s, two or more, each a direct child, with Fragments
   * opened up. A handle goes between each pair. Changing which panes there
   * are puts every pane back to its default size.
   */
  children?: React.ReactNode;
  /**
   * The way the panes run: side by side (`horizontal`) or one above the
   * other (`vertical`).
   */
  orientation?: SplitterOrientation;
  /**
   * The splitter's height. A number is pixels, and a string any CSS length.
   * A vertical splitter needs a height to split.
   */
  height?: number | string | undefined;
  /**
   * Each pane's size, in percent, in order, adding up to 100. With it, the
   * sizes are yours: update them from `onSizesChange`. Without it, each
   * pane starts at its `defaultSize`.
   */
  sizes?: number[] | undefined;
  /**
   * Called with every pane's size, in percent, whenever they change: on
   * each step of a drag or a key, on a collapse and on a reset.
   */
  onSizesChange?: (sizes: number[]) => void;
  /**
   * How far an arrow key moves a handle, in percent. Shift moves ten times
   * as far.
   */
  step?: number | undefined;
  /**
   * Shows buttons on each handle, so a pointer that can't drag can resize
   * the panes with a click or a tap: one each side of the grip that moves
   * the handle as an arrow key does, by `step`, and ten times as far with
   * Shift, and on the handle a `collapsible` pane collapses through, one
   * that collapses it and brings it back, as Enter does. The step buttons are
   * named after the pane, as "Shrink Files" and "Grow Files", which `labels`
   * can change, and the collapse button is named for the pane, as "Files",
   * with `aria-expanded` saying whether it's open. For a pane with no
   * `label`, they use `labels.pane` in its place, as "Shrink pane" and
   * "pane", so each still has a name, though the handle has none, and the
   * development warning about the missing label says so. A step button is
   * `aria-disabled`, and does nothing, while its step can't move the line
   * its way: at a pane's limit, and "Shrink" on a collapsed pane, which
   * "Grow" opens. They come
   * after the handle in the Tab order, and they sit over the line, a little
   * over the panes beside it, so a pane's content needs room at its edge
   * there.
   * @defaultValue false
   */
  stepButtons?: boolean;
  /** The names of the buttons `stepButtons` shows, and what they call a pane with no `label`. Each one left out keeps its English default. */
  labels?: SplitterLabels;
  /** Text color helper. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Background color helper. */
  bgColor?: (typeof validColors)[number] | 'inherit' | 'current';
}

/** What the splitter tells each pane it renders. */
interface PaneState {
  id: string;
  size: number;
  collapsed: boolean;
}

const PaneContext = createContext<PaneState | null>(null);

/**
 * One pane of a Splitter, sized by the splitter around it.
 *
 * @function
 * @param {SplitterPaneProps} props - Props for Splitter.Pane.
 * @param {React.Ref<HTMLDivElement>} ref - Forwarded ref to the pane's `<div>`.
 * @returns {JSX.Element} The rendered pane.
 */
export const SplitterPane = forwardRef<HTMLDivElement, SplitterPaneProps>(
  (
    {
      className,
      textColor,
      bgColor,
      label: _label,
      defaultSize: _defaultSize,
      minSize: _minSize,
      maxSize: _maxSize,
      collapsible: _collapsible,
      collapsed: _collapsed,
      defaultCollapsed: _defaultCollapsed,
      onCollapsedChange: _onCollapsedChange,
      style,
      children,
      ...props
    },
    ref
  ) => {
    const state = useContext(PaneContext);
    const { bulmaHelperClasses, rest } = useBulmaClasses({
      color: textColor,
      backgroundColor: bgColor,
      ...props,
    });
    const paneClass = usePrefixedClassNames('splitter-pane', {
      'is-collapsed': !!state?.collapsed,
    });
    return (
      <div
        ref={ref}
        className={classNames(paneClass, bulmaHelperClasses, className)}
        {...rest}
        id={state?.id ?? rest.id}
        // A percentage over a zero basis, so the server and the client lay
        // it out the same, with no measuring.
        style={state ? { ...style, flex: `${state.size} 1 0px` } : style}
        hidden={state?.collapsed || rest.hidden}
      >
        {children}
      </div>
    );
  }
);

SplitterPane.displayName = 'Splitter.Pane';

/** A pane's props as the splitter reads them off its child. */
type PaneElement = React.ReactElement<SplitterPaneProps>;

const isPane = (child: React.ReactNode): child is PaneElement =>
  isElementOf(child, SplitterPane);

/** The bounds with pane `i`'s changed, for a move that mustn't snap it shut. */
const withBound = (
  bounds: PaneBounds[],
  i: number,
  change: Partial<PaneBounds>
) => bounds.map((bound, j) => (j === i ? { ...bound, ...change } : bound));

/** The bounds with neither pane beside handle `h` able to shut. */
const opened = (bounds: PaneBounds[], h: number) =>
  withBound(withBound(bounds, h, { collapsible: false }), h + 1, {
    collapsible: false,
  });

/**
 * The handle a pane's collapse goes through: the one that speaks for it. A
 * collapsible pane that isn't last always has the handle after it, so the
 * one left without is a last pane whose neighbour can collapse too, and it
 * goes through the handle before it.
 */
const handleFor = (pane: number, bounds: PaneBounds[]) =>
  pane < bounds.length - 1 && primaryOf(pane, bounds) === pane
    ? pane
    : pane - 1;

/**
 * The `Splitter` component lays out two or more panes side by side or one above the other, with a handle between each pair to drag or move by keyboard.
 *
 * Each handle is a focusable `separator`, named by the `label` of the pane
 * it speaks for. Sizes are percentages, so the server renders the layout
 * the browser does, and `minSize` and `maxSize` also take `px` and `rem`. A
 * `collapsible` pane shuts when dragged below half its minimum, and Enter on
 * its handle shuts it and brings it back. `stepButtons` puts buttons on the
 * handles that move them, and shut a collapsible pane, with a click, for a
 * pointer that can't drag. It doesn't store sizes itself: keep them with
 * `sizes` and `onSizesChange`.
 *
 * @function
 * @param {SplitterProps} props - Props for the Splitter component.
 * @param {React.Ref<HTMLDivElement>} ref - Forwarded ref to the root `<div>`.
 * @returns {JSX.Element} The rendered splitter.
 *
 * @example
 * <Splitter height={480}>
 *   <Splitter.Pane label="Files" defaultSize={25} minSize="12rem">…</Splitter.Pane>
 *   <Splitter.Pane label="Editor">…</Splitter.Pane>
 * </Splitter>
 */
const SplitterRoot = forwardRef<HTMLDivElement, SplitterProps>(
  (
    {
      className,
      style,
      textColor,
      bgColor,
      orientation = 'horizontal',
      height,
      sizes: sizesProp,
      onSizesChange,
      step = 1,
      stepButtons = false,
      labels,
      children,
      ...props
    },
    ref
  ) => {
    const { bulmaHelperClasses, rest } = useBulmaClasses({
      color: textColor,
      backgroundColor: bgColor,
      ...props,
    });
    const vertical = orientation === 'vertical';
    const rootClass = usePrefixedClassNames('splitter', {
      'is-vertical': vertical,
    });
    const handleClass = usePrefixedClassNames('splitter-handle');
    const activeClass = usePrefixedClassNames('is-active');
    const buttonsClass = usePrefixedClassNames('splitter-buttons');
    const buttonsGroupClass = usePrefixedClassNames('splitter-buttons-group');
    const buttonClass = usePrefixedClassNames('splitter-button');

    const panes = flattenChildren(children).filter(isPane);
    const baseId = useId();
    const ids = panes.map((pane, i) => pane.props.id ?? `${baseId}-pane-${i}`);

    // The room the panes share, in pixels, and a rem, both measured in the
    // browser. Until then, only percentage limits apply.
    const [length, setLength] = useState<number | null>(null);
    const [remPx, setRemPx] = useState(16);
    const bounds: PaneBounds[] = panes.map(({ props: pane }) => ({
      min: Math.max(0, limitToPercent(pane.minSize, length, remPx) ?? 0),
      max: Math.min(100, limitToPercent(pane.maxSize, length, remPx) ?? 100),
      collapsible: !!pane.collapsible,
    }));
    const boundsKey = JSON.stringify(bounds);

    // Shuts pane `i`, giving its room to the pane across the handle that
    // speaks for it, when that pane can take it within its maximum, as a
    // drag would. A lone pane has no handle and nowhere to give its room.
    const collapseIn = (current: number[], i: number) => {
      if (current.length < 2) return current;
      const h = handleFor(i, bounds);
      const across = h === i ? i + 1 : h;
      if (current[across] + current[i] > bounds[across].max + 1e-6) {
        return current;
      }
      const next = [...current];
      next[across] += next[i];
      next[i] = 0;
      return next;
    };

    const startSizes = () => {
      const base = defaultSizes(panes.map(pane => pane.props.defaultSize));
      let next = fitSizes(base, bounds);
      panes.forEach(({ props: pane }, i) => {
        if (pane.collapsible && (pane.collapsed ?? pane.defaultCollapsed)) {
          next = collapseIn(next, i);
        }
      });
      return next;
    };

    const paneKey = ids.join('|');
    const [state, setState] = useState(() => ({
      key: paneKey,
      sizes: startSizes(),
    }));
    // A different set of panes starts over from the defaults.
    let uncontrolled = state.sizes;
    if (state.key !== paneKey) {
      uncontrolled = startSizes();
      setState({ key: paneKey, sizes: uncontrolled });
    }
    const sizes =
      sizesProp && sizesProp.length === panes.length ? sizesProp : uncontrolled;

    // The size each pane comes back at after it's shut: the last size it had
    // open, or its default.
    const restoreRef = useRef<number[]>([]);
    const defaults = defaultSizes(panes.map(pane => pane.props.defaultSize));
    sizes.forEach((size, i) => {
      if (size > 0) restoreRef.current[i] = size;
      else restoreRef.current[i] ??= defaults[i];
    });

    const collapsedAt = (layout: number[]) =>
      layout.map((size, i) => bounds[i].collapsible && size <= 1e-6);

    // Moves the layout on, telling the app and each pane whose collapse
    // changed, unless the change came from its own `collapsed`. A move that
    // would collapse or open a pane whose `collapsed` the app holds only
    // asks: the app's answer comes back through `collapsed`.
    const sizesRef = useRef(sizes);
    sizesRef.current = sizes;
    const panesRef = useRef(panes);
    panesRef.current = panes;
    const commit = (next: number[], fromProp = false) => {
      const previous = sizesRef.current;
      if (sameSizes(previous, next)) return;
      const before = collapsedAt(previous);
      const after = collapsedAt(next);
      const flipped = after.flatMap((shut, i) =>
        shut !== before[i] ? [i] : []
      );
      if (
        !fromProp &&
        flipped.some(i => panesRef.current[i].props.collapsed !== undefined)
      ) {
        flipped.forEach(i =>
          panesRef.current[i].props.onCollapsedChange?.(after[i])
        );
        return;
      }
      sizesRef.current = next;
      if (!sizesProp) setState(current => ({ ...current, sizes: next }));
      onSizesChange?.(next);
      if (!fromProp) {
        flipped.forEach(i =>
          panesRef.current[i].props.onCollapsedChange?.(after[i])
        );
      }
    };

    // Brings pane `i` back at its restore size, taken from across the handle
    // that speaks for it.
    // A lone pane never shuts, so there's always a handle here.
    const expand = (current: number[], i: number) => {
      const h = handleFor(i, bounds);
      const target = restoreRef.current[i];
      const total = current[h] + current[h + 1];
      return resizePair(
        current,
        h,
        h === i ? target : total - target,
        // Opening one pane snaps neither shut: it stops at the limits.
        opened(bounds, h)
      );
    };

    // A pane's own `collapsed` moving: shut it or bring it back, before the
    // browser paints.
    const collapsedProps = panes.map(pane =>
      pane.props.collapsible ? pane.props.collapsed : undefined
    );
    const collapsedKey = JSON.stringify(collapsedProps);
    useClientLayoutEffect(() => {
      const current = sizesRef.current;
      const shut = collapsedAt(current);
      let next = current;
      collapsedProps.forEach((wanted, i) => {
        if (wanted === undefined || wanted === shut[i]) return;
        next = wanted ? collapseIn(next, i) : expand(next, i);
      });
      commit(next, true);
      // collapsedKey stands for collapsedProps.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [collapsedKey]);

    // Measuring: the room the panes share, so `px` and `rem` limits can turn
    // into percentages, then the layout fitted to them.
    const rootRef = useRef<HTMLDivElement | null>(null);
    const setRefs = useCallback(
      (node: HTMLDivElement | null) => {
        rootRef.current = node;
        if (typeof ref === 'function') return ref(node);
        if (ref) ref.current = node;
      },
      [ref]
    );
    // The room the panes share: the root's length less its handles'.
    const roomOf = useCallback(() => {
      const root = rootRef.current;
      /* istanbul ignore next: measuring only runs while it's mounted */
      if (!root) return null;
      const along = (el: Element) => {
        const rect = el.getBoundingClientRect();
        return vertical ? rect.height : rect.width;
      };
      const handles = Array.from(root.children).filter(child =>
        child.matches('[role="separator"]')
      );
      const room =
        along(root) - handles.reduce((sum, handle) => sum + along(handle), 0);
      return room > 0 ? room : null;
    }, [vertical]);
    const measure = useCallback(() => {
      setLength(roomOf());
      setRemPx(remPxOf(document.documentElement));
    }, [roomOf]);
    useClientLayoutEffect(() => {
      measure();
      const root = rootRef.current;
      if (!root || typeof ResizeObserver === 'undefined') return;
      const resizes = new ResizeObserver(measure);
      resizes.observe(root);
      return () => resizes.disconnect();
    }, [measure]);
    // Limits that changed, from measuring or from props: fit the layout.
    useClientLayoutEffect(() => {
      commit(fitSizes(sizesRef.current, bounds));
      // boundsKey stands for bounds.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [boundsKey]);

    const rtl = () =>
      !!rootRef.current &&
      getComputedStyle(rootRef.current).direction === 'rtl';

    // ---- Dragging ----
    // The layout and the room as each handle's drag starts, which its steps
    // move from. Each handle keeps its own, so two dragged at once, as two
    // fingers can, don't move from each other's start.
    const dragStartsRef = useRef(
      new Map<number, { sizes: number[]; pixels: number }>()
    );
    const startDrag = (h: number) => () => {
      const pixels = roomOf();
      if (!pixels) return false;
      dragStartsRef.current.set(h, { sizes: sizesRef.current, pixels });
      return true;
    };
    const endDrag = (h: number) => () => {
      dragStartsRef.current.delete(h);
    };
    const dragBy = (h: number) => (moved: number) => {
      const start = dragStartsRef.current.get(h)!;
      commit(
        resizePair(
          sizesRef.current,
          h,
          start.sizes[h] + (moved / start.pixels) * 100,
          bounds
        )
      );
    };

    // Double-click: the two panes back to their default share of the room.
    const reset = (h: number) => () => {
      const current = sizesRef.current;
      const total = current[h] + current[h + 1];
      const pair = defaults[h] + defaults[h + 1];
      const target = pair > 0 ? (defaults[h] / pair) * total : total / 2;
      const next = [...current];
      next[h] = target;
      next[h + 1] = total - target;
      commit(fitSizes(next, bounds));
    };

    // ---- Keys ----
    // Keys move within the limits; Enter is what shuts a pane.
    // A step's move, kept within both panes' limits and never shutting one.
    const stepped = (
      current: number[],
      h: number,
      by: number,
      open = opened(bounds, h)
    ) => resizePair(current, h, current[h] + by * step, open);
    const stepBy = (h: number) => (by: number) => {
      commit(stepped(sizesRef.current, h, by));
    };
    const toLimit = (h: number, end: boolean) => () => {
      const current = sizesRef.current;
      const primary = primaryOf(h, bounds);
      const open = opened(bounds, h);
      const range = primaryRange(current, h, primary, open);
      const size = end ? range.max : range.min;
      const total = current[h] + current[h + 1];
      commit(resizePair(current, h, primary === h ? size : total - size, open));
    };
    const toggle = (h: number) => () => {
      const primary = primaryOf(h, bounds);
      if (!bounds[primary].collapsible) return false;
      const current = sizesRef.current;
      commit(
        current[primary] > 1e-6
          ? collapseIn(current, primary)
          : expand(current, primary)
      );
      return true;
    };

    // A handle names its pane, so a pane without a label leaves it nameless,
    // and its buttons named with `labels.pane`.
    const unnamed = panes
      .slice(0, -1)
      .some((_, h) => !panes[primaryOf(h, bounds)].props.label);
    useEffect(() => {
      if (!unnamed) return;
      const message =
        '[bestax-bulma] <Splitter> has a handle whose pane has no label. ' +
        'Give each Splitter.Pane a label, so a screen reader can say which ' +
        'pane a handle resizes.';
      if (stepButtons) {
        warnOnce(
          'Splitter:unlabelled-buttons',
          `${message} With stepButtons, that handle's buttons call it ` +
            'labels.pane, "pane" by default, until it has one.'
        );
      } else {
        warnOnce('Splitter:unlabelled', message);
      }
    }, [unnamed, stepButtons]);

    // A step button's name, from `labels` or in English, for what the pane
    // is called.
    const nameFor = (key: 'shrink' | 'grow', english: string, pane: string) =>
      labels?.[key]?.(pane) || `${english} ${pane}`;
    // The buttons on handle `h`: toward the start shrinks the pane before
    // it, and grows the one after.
    const buttonsFor = (h: number, primary: number, shut: boolean) => {
      if (!stepButtons) return undefined;
      // A pane with no label goes by `labels.pane`, so no button is nameless.
      const pane = panes[primary].props.label || labels?.pane || 'pane';
      const shrink = nameFor('shrink', 'Shrink', pane);
      const grow = nameFor('grow', 'Grow', pane);
      const before = primary === h;
      // A step that can't move the line its way, at either pane's limit,
      // or on a shut pane before the handle for one toward the start, leaves
      // its button aria-disabled: the move `stepBy` makes, by its sign.
      const open = opened(bounds, h);
      const stuck = (by: 1 | -1) =>
        (stepped(sizes, h, by, open)[h] - sizes[h]) * by <= EPS;
      return {
        className: buttonsClass,
        groupClass: buttonsGroupClass,
        buttonClass,
        start: before ? shrink : grow,
        end: before ? grow : shrink,
        startDisabled: stuck(-1),
        endDisabled: stuck(1),
        // On the handle the pane collapses through, which a middle pane's
        // first handle isn't, named after the pane: its label, as the
        // handle's, or `labels.pane` without one.
        toggle:
          bounds[primary].collapsible && handleFor(primary, bounds) === h
            ? {
                name: pane,
                side: before ? ('start' as const) : ('end' as const),
                collapsed: shut,
              }
            : undefined,
      };
    };

    const collapsed = collapsedAt(sizes);
    const items: React.ReactNode[] = [];
    panes.forEach((pane, i) => {
      items.push(
        <PaneContext.Provider
          // Children.toArray, under flattenChildren, keys every child.
          key={`pane-${String(pane.key)}`}
          value={{ id: ids[i], size: sizes[i], collapsed: collapsed[i] }}
        >
          {pane}
        </PaneContext.Provider>
      );
      if (i === panes.length - 1) return;
      const primary = primaryOf(i, bounds);
      const range = primaryRange(sizes, i, primary, bounds);
      items.push(
        <ResizeHandle
          key={`handle-${i}`}
          className={handleClass}
          activeClass={activeClass}
          orientation={vertical ? 'horizontal' : 'vertical'}
          valueNow={range.now}
          valueMin={range.min}
          valueMax={range.max}
          controls={ids[primary]}
          label={panes[primary].props.label}
          rtl={rtl}
          onDragStart={startDrag(i)}
          onDrag={dragBy(i)}
          onDragEnd={endDrag(i)}
          onStep={stepBy(i)}
          onHome={toLimit(i, false)}
          onEnd={toLimit(i, true)}
          onEnter={toggle(i)}
          onReset={reset(i)}
          buttons={buttonsFor(i, primary, collapsed[primary])}
        />
      );
    });

    return (
      <div
        ref={setRefs}
        className={classNames(rootClass, bulmaHelperClasses, className)}
        style={height !== undefined ? { ...style, height } : style}
        {...rest}
      >
        {items}
      </div>
    );
  }
);

SplitterRoot.displayName = 'Splitter';

export const Splitter = withSubComponents(SplitterRoot, {
  Pane: SplitterPane,
});

export default Splitter;
