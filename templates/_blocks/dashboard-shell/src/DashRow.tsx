// A dashboard's rows, and the lines of panels in them. A row is a Collapse
// whose trigger names it, counts its panels and flags what's firing. A line
// lays its panels side by side from the desktop breakpoint up, each with its
// share of the width, and under each other below it. While the layout is
// being edited a line is a Splitter, and rows and panels move by buttons.
import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useRef,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  Collapse,
  Divider,
  Flex,
  Icon,
  IconButton,
  Span,
  Splitter,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { PaleTag } from '../pale-tones';
import { moved, orderOf, useDashboard } from './state.tsx';
import { useWide } from './useWide.ts';

interface Moves {
  /** The ids, in the order on screen. */
  order: string[];
  move: (id: string, by: -1 | 1) => void;
}

const RowsContext = createContext<Moves | null>(null);
const LineContext = createContext<Moves | null>(null);
const RowContext = createContext<string | null>(null);

/** The id of the row a panel sits in, for a link to the panel. */
export const useRow = () => useContext(RowContext);

/** The line a panel sits in, for its move buttons while the layout is edited. */
export const useLine = () => useContext(LineContext);

/** The children that are elements with an `id`, which rows and panels are. */
function withIds(children: ReactNode) {
  return Children.toArray(children).filter(
    (child): child is ReactElement<{ id: string }> =>
      isValidElement<{ id?: unknown }>(child) &&
      typeof child.props.id === 'string'
  );
}

/**
 * Anything with an `id`, such as the app shell's row links, in the order the
 * visitor has given the rows.
 */
export function useRowOrder<T extends { id: string }>(rows: readonly T[]): T[] {
  const { layout } = useDashboard();
  const order = orderOf(
    rows.map(row => row.id),
    layout.rows
  );
  return order.map(id => rows.find(row => row.id === id) as T);
}

/** The dashboard's rows, each a `DashRow`, in the order the visitor has given them. */
export function DashRows({ children }: { children: ReactNode }) {
  const { layout, changeLayout } = useDashboard();
  const rows = withIds(children);
  const order = orderOf(
    rows.map(row => row.props.id),
    layout.rows
  );
  const move = (id: string, by: -1 | 1) =>
    changeLayout(current => ({ ...current, rows: moved(order, id, by) }));
  return (
    <RowsContext.Provider value={{ order, move }}>
      <Flex flexDirection="column" gap="2">
        {order.map(id => rows.find(row => row.props.id === id))}
      </Flex>
    </RowsContext.Provider>
  );
}

/** Brings the panel a link named into view, once its row has drawn it. */
function showPanel(arrivingRef: RefObject<string | null>) {
  const panel =
    arrivingRef.current && document.getElementById(arrivingRef.current);
  if (!panel) return;
  arrivingRef.current = null;
  panel.scrollIntoView();
}

export interface DashRowProps {
  /** The row's `id` on the page, which the app shell's row link goes to. */
  id: string;
  title: string;
  /** How many panels it holds, beside its title. */
  count?: number;
  /** How many of its alerts are firing. */
  firing?: number;
  /** A line of its figures, shown at the end of its heading while it's folded. */
  summary?: ReactNode;
  /**
   * Whether it starts open, until the visitor folds or opens it.
   * @defaultValue true
   */
  defaultOpen?: boolean;
  /** Its panels. They render only while the row is open, so a folded row does no work. */
  children?: ReactNode;
}

/**
 * A row of panels under a heading that folds it. The visitor's choice stays
 * in their browser, and a link to the row opens it.
 */
export function DashRow({
  id,
  title,
  count,
  firing = 0,
  summary,
  defaultOpen = true,
  children,
}: DashRowProps) {
  const { folds, setFolded, editing } = useDashboard();
  const rows = useContext(RowsContext);
  const open = !(folds[id] ?? !defaultOpen);
  const place = rows ? rows.order.indexOf(id) : -1;
  const movable = editing && rows !== null;

  // A link to the row, `#disk`, or to a panel in it, `#disk/space`, opens the
  // row if it's folded. The browser finds the row by itself, and a panel is
  // brought into view here.
  const arrivingRef = useRef<string | null>(null);
  useEffect(() => {
    const arrive = () => {
      const [row, panel] = window.location.hash.slice(1).split('/');
      if (row !== id) return;
      setFolded(id, false);
      arrivingRef.current = panel ?? null;
      showPanel(arrivingRef);
    };
    arrive();
    window.addEventListener('hashchange', arrive);
    return () => window.removeEventListener('hashchange', arrive);
  }, [id, setFolded]);
  useEffect(() => {
    if (open) showPanel(arrivingRef);
  }, [open]);

  const fold = (folded: boolean) => {
    setFolded(id, folded);
    // An address that still names the row would open it again on a reload,
    // and leave its link with nothing to change the next time it's used.
    const { hash, pathname, search } = window.location;
    if (folded && hash.slice(1).split('/')[0] === id)
      window.history.replaceState(
        window.history.state,
        '',
        `${pathname}${search}`
      );
  };

  return (
    <Flex as="section" id={id} aria-label={title} pos="relative">
      {/* The trigger is a button, so the row's heading is one a screen reader
          alone gets, between the page's title and its panels'. */}
      <Title as="h2" visibility="sr-only">
        {title}
      </Title>
      <Collapse
        open={open}
        onOpenChange={next => fold(!next)}
        flexGrow="1"
        // A panel's menu hangs past the row's foot, which a sliding row clips.
        animation={false}
        className="dashboard-row"
        trigger={
          <Flex
            alignItems="center"
            // On the narrowest phones a long title and its tags don't fit one line.
            flexWrap="wrap"
            gap="2"
            py="2"
            // Room for the buttons that move the row, which sit over its end.
            style={movable ? { paddingInlineEnd: '4.5rem' } : undefined}
          >
            <Icon
              name={open ? 'chevron-down' : 'chevron-right'}
              size="small"
              textColor="grey"
            />
            <Strong textSize="5">{title}</Strong>
            {count !== undefined && (
              <Span textSize="7" textColor="grey" flexShrink="0">
                {count} {count === 1 ? 'panel' : 'panels'}
              </Span>
            )}
            {firing > 0 && (
              <PaleTag color="danger" isRounded>
                <Icon name="bell" size="small" />
                <Span>{firing} firing</Span>
              </PaleTag>
            )}
            <Divider flexGrow="1" my="0" mx="2" />
            {!open && summary && (
              <Flex gap="4" textSize="7" textColor="grey" displayMobile="none">
                {summary}
              </Flex>
            )}
          </Flex>
        }
      >
        <RowContext.Provider value={id}>{open && children}</RowContext.Provider>
      </Collapse>
      {movable && (
        // On the heading's line and out of the row's own layout, so its
        // panels are as wide while they're resized as they are after.
        <Flex
          pos="absolute"
          pt="2"
          style={{ insetBlockStart: 0, insetInlineEnd: 0 }}
        >
          <IconButton
            icon="arrow-up"
            aria-label={`Move ${title} up`}
            size="small"
            color="text"
            disabled={place <= 0}
            onClick={() => rows.move(id, -1)}
          />
          <IconButton
            icon="arrow-down"
            aria-label={`Move ${title} down`}
            size="small"
            color="text"
            disabled={place === rows.order.length - 1}
            onClick={() => rows.move(id, 1)}
          />
        </Flex>
      )}
    </Flex>
  );
}

export interface DashLineProps {
  /** The line's name in the saved layout, one of a kind on its dashboard. */
  id: string;
  /**
   * Each panel's share of the width, in the panels' order, as percentages
   * that add up to 100. Left out, they share it evenly.
   */
  sizes?: number[];
  /**
   * A line of small tiles, which sit two across on a phone and three on a
   * tablet in place of stacking. On the narrowest phones they stack too.
   */
  tiles?: boolean;
  /** The panels: `DashPanel`s, each with an `id`. */
  children: ReactNode;
}

/**
 * A line of panels, side by side from the desktop breakpoint up and under
 * each other below it. Editing the layout makes it a Splitter there, whose
 * bars resize the panels, and gives each panel buttons that move it along
 * the line.
 */
export function DashLine({
  id,
  sizes,
  tiles = false,
  children,
}: DashLineProps) {
  const { layout, editing, changeLayout } = useDashboard();
  const wide = useWide();
  const panels = withIds(children) as ReactElement<{
    id: string;
    title?: string;
  }>[];
  const ids = panels.map(panel => panel.props.id);
  const even = ids.map(() => 100 / ids.length);
  const own = sizes && sizes.length === ids.length ? sizes : even;
  const saved = layout.lines?.[id];
  const order = orderOf(ids, saved?.order);
  // A saved line holds its sizes in the order it shows the panels. The
  // line's own sizes follow the panels wherever they move.
  const kept =
    saved !== undefined &&
    saved.sizes.length === ids.length &&
    order.every((panel, k) => panel === saved.order[k]);
  const shares = kept
    ? saved.sizes
    : order.map(panel => own[ids.indexOf(panel)]);
  const keep = (nextOrder: string[], nextSizes: number[]) =>
    changeLayout(current => ({
      ...current,
      lines: {
        ...current.lines,
        [id]: { order: nextOrder, sizes: nextSizes },
      },
    }));
  const move = (panel: string, by: -1 | 1) => {
    const next = moved(order, panel, by);
    // Each panel keeps its share as it moves.
    keep(
      next,
      next.map(other => shares[order.indexOf(other)])
    );
  };
  // Low enough that no panel starts under it, so opening the editor changes
  // nothing and every bar has room to move.
  const least = Math.min(15, 50 / ids.length, ...shares);
  const inOrder = order.map(
    panel =>
      panels.find(other => other.props.id === panel) as (typeof panels)[number]
  );

  return (
    <LineContext.Provider value={{ order, move }}>
      {editing && wide ? (
        <Splitter
          sizes={shares}
          onSizesChange={next => keep(order, next)}
          stepButtons
          mb="3"
        >
          {inOrder.map((panel, k) => (
            <Splitter.Pane
              key={order[k]}
              label={panel.props.title ?? order[k]}
              minSize={least}
              p="1"
            >
              {panel}
            </Splitter.Pane>
          ))}
        </Splitter>
      ) : (
        <div
          className={tiles ? 'dashboard-line is-tiles' : 'dashboard-line'}
          style={
            {
              '--dashboard-line-columns': shares
                .map(share => `minmax(0, ${share}fr)`)
                .join(' '),
            } as CSSProperties
          }
        >
          {inOrder}
        </div>
      )}
    </LineContext.Provider>
  );
}
