import React, {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { classNames, usePrefixedClassNames } from '../helpers/classNames';
import { useBulmaClasses, BulmaClassesProps } from '../helpers/useBulmaClasses';
import { withSubComponents } from '../helpers/withSubComponents';
import { buttonType } from '../helpers/buttonType';
import { type PolymorphicRef } from '../helpers/polymorphic';
import { isDev, warnOnce } from '../helpers/devWarnings';
import { useLatestRef } from '../helpers/useLatestRef';
import { useIsHydrated } from '../helpers/useIsHydrated';
import { useClientLayoutEffect } from '../helpers/useClientLayoutEffect';
import { useNumberFormat } from '../helpers/localeFormat';
import { visuallyHidden } from '../helpers/statusRegion';
import { usePrefersReducedMotion } from '../helpers/usePrefersReducedMotion';
import { useSwipe } from '../helpers/useSwipe';
import { ChevronNextIcon, ChevronPrevIcon } from '../helpers/chevronIcons';
import { moveFocusOut } from '../helpers/moveFocusOut';
import { Modal } from './Modal';
import { Button } from '../elements/Button';
import { Buttons } from '../elements/Buttons';
import { Figure } from '../elements/Figure';
import { Loader } from '../elements/Loader';

/** One image a Lightbox shows. */
export interface LightboxItem {
  /** The full-size image's URL. */
  src: string;
  /**
   * The image's text alternative, which the status line reads after each
   * move. In a viewer the image is the content, so `''` is almost never
   * right; a development build warns once for an item without one.
   */
  alt: string;
  /** Shown under the image as its `<figcaption>`. */
  caption?: React.ReactNode;
  /** The `<img>`'s `srcSet`, so the browser picks a size for the screen. Preloading uses it too. */
  srcSet?: string;
  /** The `<img>`'s `sizes`, read with `srcSet`. */
  sizes?: string;
}

/**
 * The words a Lightbox writes. Each is English unless you give your own,
 * and the numbers in the default progress line are written in the
 * `LocaleProvider`'s locale.
 */
export interface LightboxLabels {
  /**
   * The close button's name.
   * @defaultValue 'Close'
   */
  close?: string;
  /**
   * The previous button's name.
   * @defaultValue 'Previous image'
   */
  previous?: string;
  /**
   * The next button's name.
   * @defaultValue 'Next image'
   */
  next?: string;
  /**
   * The zoom-in button's name.
   * @defaultValue 'Zoom in'
   */
  zoomIn?: string;
  /**
   * The zoom-out button's name.
   * @defaultValue 'Zoom out'
   */
  zoomOut?: string;
  /**
   * The button that fits the image again.
   * @defaultValue 'Reset zoom'
   */
  resetZoom?: string;
  /**
   * The name of the pan button that shows more of a zoomed image's left
   * side, as Left Arrow does.
   * @defaultValue 'Pan left'
   */
  panLeft?: string;
  /**
   * The name of the pan button that shows more of its right side.
   * @defaultValue 'Pan right'
   */
  panRight?: string;
  /**
   * The name of the pan button that shows more of its top.
   * @defaultValue 'Pan up'
   */
  panUp?: string;
  /**
   * The name of the pan button that shows more of its bottom.
   * @defaultValue 'Pan down'
   */
  panDown?: string;
  /**
   * The `Loader`'s name while an image loads.
   * @defaultValue 'Loading image'
   */
  loading?: string;
  /**
   * Shown, above the alt text, when an image fails to load. The status line
   * for a failed image starts with it, then a space and the line a loaded
   * image gets, so write it as a whole sentence, punctuated as your language
   * does.
   * @defaultValue "This image didn't load."
   */
  loadError?: string;
  /**
   * The button that tries a failed image again.
   * @defaultValue 'Retry'
   */
  retry?: string;
  /**
   * The start of the status line read after each move, which goes on with
   * a colon and the image's alt: "Image 3 of 10: Harbour at dusk". For a
   * failed image, `loadError` and a space come first. It gets the image's
   * place counting from 1, and the number of images.
   * @defaultValue (current, total) => 'Image ' + current + ' of ' + total
   */
  progress?: (current: number, total: number) => string;
}

/**
 * Props for the Lightbox component. Its children render where it stands,
 * with no wrapper. The helper props, the other attributes and the `ref`
 * land on the viewer's `.modal` element while it's open.
 * @extraProp {React.Ref<HTMLDivElement>} [ref] - Ref forwarded to the viewer's `.modal` element, `null` while it's closed.
 */
export interface LightboxProps
  extends
    Omit<
      React.HTMLAttributes<HTMLDivElement>,
      'onChange' | 'defaultValue' | 'color'
    >,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /** The images, in order. */
  items: LightboxItem[];
  /** Rendered in place: usually `Lightbox.Trigger`s, in whatever layout you like. */
  children?: React.ReactNode;
  /** Whether the viewer is open (controlled). With no `items` it shows nothing. */
  open?: boolean | undefined;
  /**
   * Whether the viewer starts open (uncontrolled).
   * @defaultValue false
   */
  defaultOpen?: boolean;
  /**
   * Called when a trigger, the close button, Escape, a click on the
   * background or a swipe down opens or closes the viewer, and with `false`
   * when `items` goes from some to none while it's open.
   */
  onOpenChange?: (open: boolean) => void;
  /**
   * The index of the image shown (controlled). A value past either end is
   * shown as the last or the first image, or wrapped round with `repeat`,
   * without calling `onChange`.
   */
  value?: number | undefined;
  /**
   * The image an uncontrolled viewer shows when something other than a
   * trigger opens it. A trigger opens at its own `index`.
   * @defaultValue 0
   */
  defaultValue?: number | undefined;
  /**
   * Called with the new index when an arrow, a key or a swipe changes the
   * image, and when a trigger opens the viewer, with the trigger's `index`
   * even when that's the image already shown, before `onOpenChange(true)`.
   * A parent that opens the viewer from `value` hears the trigger that way.
   */
  onChange?: ((value: number) => void) | undefined;
  /**
   * Go from the last image to the first and back, as Carousel does. Off,
   * the previous and next buttons are `aria-disabled` at the ends.
   * @defaultValue true
   */
  repeat?: boolean;
  /**
   * Zoom with the buttons, the wheel, a double click or tap, pinch and the
   * `+`, `-` and `0` keys, and pan a zoomed image by dragging or with the
   * arrow keys. Zoom waits for the image to load, and an image that fails
   * to load is fitted again. As the viewer resizes, a zoomed image is kept
   * to its edges, as a pan keeps it. `false` drops the zoom buttons and all
   * of it.
   * @defaultValue true
   */
  zoomable?: boolean;
  /**
   * How far an image zooms, as a multiple of its fitted size. The smallest
   * zoom is always the fitted size.
   * @defaultValue 3
   */
  maxZoom?: number;
  /**
   * Shows four buttons along the bottom while the image is zoomed, so a
   * pointer that can't drag can pan it with a click or a tap. Each pans it
   * as the arrow key pointing the same way does, and is `aria-disabled`
   * while the image can go no further that way, as the zoom buttons are at
   * their limits: at an edge, and both ways along an axis the zoomed image
   * still fits the viewer. Their names come from `labels`. They go
   * as the image is fitted again, as it is when it fails to load, and focus
   * on one then waits on the dialog.
   * With `zoomable` off there's no zoom, so there are none.
   * @defaultValue false
   */
  panButtons?: boolean;
  /**
   * Close on Escape. Only the topmost open overlay answers, as with Modal.
   * @defaultValue true
   */
  closeOnEscape?: boolean;
  /**
   * Close on a click on the dark background around the image. The space
   * around the image, beside the toolbar's buttons and under the caption is
   * all background, except between two of `panButtons`' buttons, where a
   * click does nothing.
   * @defaultValue true
   */
  closeOnClickOutside?: boolean;
  /**
   * Renders the viewer into a portal: `true` for the `ConfigProvider`'s
   * `portalContainer` (`document.body` by default), a selector string, or an
   * element. `false` renders it in place. It's on by default, unlike Modal's,
   * Dialog's and Command.Dialog's, because its triggers sit in gallery
   * cells, and a cell with a transform or a filter would trap a viewer
   * rendered in place.
   * @defaultValue true
   */
  portal?: boolean | string | HTMLElement;
  /**
   * The dialog's accessible name. It stays the same from image to image;
   * the status line says which image is shown.
   * @defaultValue 'Image viewer'
   */
  ariaLabel?: string;
  /** The words it writes, for another language. */
  labels?: LightboxLabels;
}

/**
 * The Lightbox.Trigger component's own props, on top of the attributes of
 * whatever element `as` renders.
 */
export interface LightboxTriggerOwnProps extends Omit<
  BulmaClassesProps,
  'color' | 'backgroundColor'
> {
  /** The index in `items` the viewer opens at. */
  index: number;
  /**
   * What the button shows: a thumbnail, or text such as "View all photos".
   * A ratio `Image` here takes `as="div"`, since its `<figure>` would keep
   * the image's alt from naming the button.
   */
  children?: React.ReactNode;
  /** Additional CSS classes. */
  className?: string | undefined;
}

/**
 * Props for Lightbox.Trigger, a `<button type="button"
 * aria-haspopup="dialog">` that opens the viewer. Its content names it, so
 * give the thumbnail inside a real `alt`. A ratio `Image` renders a
 * `<figure>`, and an image inside a figure doesn't name the button around
 * it, so give that `Image` `as="div"`. A development build warns for a
 * trigger outside a `Lightbox` or with no name.
 * @extraProp {PolymorphicRef<React.ElementType>} [ref] - Ref forwarded to the element `as` renders: the `<button>`, or what `Button` renders.
 */
export type LightboxTriggerProps<T extends React.ElementType = 'button'> =
  LightboxTriggerOwnProps &
    Omit<
      React.ComponentPropsWithoutRef<T>,
      keyof LightboxTriggerOwnProps | 'as' | ElementColor<T>
    > & {
      /**
       * Renders the trigger through another component, which gets its class,
       * `aria-haspopup`, `type="button"`, click handler and ref along with
       * its own props. `as={Button} color="link"` draws it as Bulma's link
       * button. `color` is taken only with a component: on an element it
       * would be HTML's old presentational attribute.
       */
      as?: T | undefined;
    };

/**
 * `color`, for an element `as`: a `<button>` or another tag takes no
 * `color`, as Link and Navbar.Item take none, while a component such as
 * Button keeps its own.
 */
type ElementColor<T extends React.ElementType> = T extends string
  ? 'color'
  : never;

/**
 * Lightbox.Trigger's call signatures, those of `PolymorphicComponent` over
 * `LightboxTriggerProps`, so `color` follows `as` as described there.
 */
interface LightboxTriggerComponent {
  <T extends React.ElementType = 'button'>(
    props: LightboxTriggerProps<T> & { ref?: PolymorphicRef<T> }
  ): React.ReactElement | null;
  // The derivation overload `PolymorphicComponent` documents.
  (
    props: LightboxTriggerProps & { ref?: PolymorphicRef<'button'> }
  ): React.ReactElement | null;
  displayName?: string;
}

/**
 * The shape the implementation destructures. The public contract is the
 * generic `LightboxTriggerProps<T>` above.
 */
type LightboxTriggerImplProps = LightboxTriggerOwnProps & {
  as?: React.ElementType;
  color?: string;
  type?: React.ButtonHTMLAttributes<HTMLButtonElement>['type'];
  onClick?: React.MouseEventHandler<HTMLElement>;
};

/** What a trigger asks of the Lightbox around it. */
interface LightboxContextValue {
  openAt: (index: number) => void;
}

const LightboxContext = createContext<LightboxContextValue | null>(null);

/** Each zoom button or key multiplies or divides the zoom by this. */
const ZOOM_STEP = 1.5;
/** Where a double click or a double tap zooms to. */
const DOUBLE_ZOOM = 2;
/** How far an arrow key pans a zoomed image, in CSS pixels. */
const PAN_STEP = 50;
/** How long an image can take before the Loader shows, in milliseconds. */
const LOADER_DELAY = 300;
/** How long the status line waits after a change, so a quick run of moves is read once. */
const STATUS_DELAY = 500;
/** How far a finger can move and still tap, in CSS pixels. */
const TAP_SLOP = 10;
/** The longest gap between the two taps of a double tap, in milliseconds. */
const DOUBLE_TAP_TIME = 300;
/** How far apart the two taps of a double tap can land, in CSS pixels. */
const DOUBLE_TAP_SLOP = 30;
/** A pinch that ends this close to the fitted size snaps back to it. */
const SNAP_ZOOM = 1.01;

/**
 * The zoom and pan of the image shown: `zoom` as a multiple of its fitted
 * size, and `x` and `y` how far its centre has moved from where it rests.
 * `animate` is off while a gesture drives it, so the image follows the
 * pointer rather than easing after it.
 */
interface View {
  zoom: number;
  x: number;
  y: number;
  animate: boolean;
}

const FITTED: View = { zoom: 1, x: 0, y: 0, animate: true };

/**
 * Where the image rests and how much room the viewer has, in the viewer's
 * own coordinates. Read from the layout, which a transform doesn't change,
 * so it holds while the image is zoomed or easing.
 */
interface Geometry {
  /** The image's centre at rest. */
  cx: number;
  cy: number;
  /** Its fitted size. */
  width: number;
  height: number;
  /** The viewer's size. */
  viewWidth: number;
  viewHeight: number;
  /** Where the viewer sits on screen, to turn a pointer into its coordinates. */
  left: number;
  top: number;
}

/**
 * Reads the image's resting box and the viewer's size.
 *
 * @function
 * @param {HTMLElement} image - The image shown.
 * @param {HTMLElement} root - The viewer, its `.modal` element.
 * @returns {Geometry} The geometry the zoom and pan are kept within.
 */
function measure(image: HTMLElement, root: HTMLElement): Geometry {
  let x = 0;
  let y = 0;
  for (
    let node: HTMLElement | null = image;
    node && node !== root;
    node = node.offsetParent as HTMLElement | null
  ) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  const box = root.getBoundingClientRect();
  return {
    cx: x + image.offsetWidth / 2,
    cy: y + image.offsetHeight / 2,
    width: image.offsetWidth,
    height: image.offsetHeight,
    viewWidth: root.clientWidth,
    viewHeight: root.clientHeight,
    left: box.left,
    top: box.top,
  };
}

/** Whether two measures are the same. */
const sameGeometry = (a: Geometry, b: Geometry) =>
  (Object.keys(a) as (keyof Geometry)[]).every(key => a[key] === b[key]);

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/**
 * The offsets along one axis that put the image's start edge on the
 * viewer's, and its end edge, and whether it's larger than the viewer that
 * way, so it can move between them.
 */
function axisBounds(centre: number, size: number, room: number, zoom: number) {
  const half = (size * zoom) / 2;
  return {
    overflows: half * 2 > room,
    start: half - centre,
    end: room - centre - half,
  };
}

/**
 * An offset along one axis, kept to the image's edges: a zoomed image wider
 * than the viewer can't leave a gap at either side, and one that still fits
 * stays where it rests, moved only as far as it takes to keep it in view.
 */
function fitAxis(
  offset: number,
  centre: number,
  size: number,
  room: number,
  zoom: number
): number {
  const { overflows, start, end } = axisBounds(centre, size, room, zoom);
  return overflows ? clamp(offset, end, start) : clamp(0, start, end);
}

/**
 * Which ways a pan can still move the view, within the bounds `fitView`
 * keeps it to: a pan left raises `x` toward its start bound, and a pan up
 * `y`.
 */
function panRoomOf(view: View, geometry: Geometry): PanRoom {
  const x = axisBounds(
    geometry.cx,
    geometry.width,
    geometry.viewWidth,
    view.zoom
  );
  const y = axisBounds(
    geometry.cy,
    geometry.height,
    geometry.viewHeight,
    view.zoom
  );
  // An axis the image still fits holds its offset between the two bounds,
  // so neither way has room. Within a hundredth of a pixel of a bound is on
  // it, since a zoom about a point can land a rounding error inside one.
  return {
    left: view.x < x.start - EDGE_TOLERANCE,
    right: view.x > x.end + EDGE_TOLERANCE,
    up: view.y < y.start - EDGE_TOLERANCE,
    down: view.y > y.end + EDGE_TOLERANCE,
  };
}

/** The view, with its offsets kept to the image's edges. */
function fitView(view: View, geometry: Geometry): View {
  return {
    ...view,
    x: fitAxis(
      view.x,
      geometry.cx,
      geometry.width,
      geometry.viewWidth,
      view.zoom
    ),
    y: fitAxis(
      view.y,
      geometry.cy,
      geometry.height,
      geometry.viewHeight,
      view.zoom
    ),
  };
}

/**
 * The view at another zoom, with the point under `(px, py)`, in the
 * viewer's coordinates, still there.
 */
function zoomView(
  view: View,
  zoom: number,
  px: number,
  py: number,
  geometry: Geometry,
  animate: boolean
): View {
  if (zoom <= 1) return { ...FITTED, animate };
  const ratio = zoom / view.zoom;
  const dx = px - geometry.cx;
  const dy = py - geometry.cy;
  return fitView(
    {
      zoom,
      x: dx - (dx - view.x) * ratio,
      y: dy - (dy - view.y) * ratio,
      animate,
    },
    geometry
  );
}

/**
 * Whether a button has an accessible name from what it holds: its own
 * label, text, an image's alt or a label on an element inside, leaving out
 * what's hidden from assistive technology and what's inside a `<figure>`,
 * whose content doesn't name the button around it. A development check, so
 * it reads the common sources rather than the whole name computation.
 */
function hasName(element: Element): boolean {
  if (
    (element.getAttribute('aria-label') || '').trim() ||
    (element.getAttribute('aria-labelledby') || '').trim() ||
    (element.getAttribute('title') || '').trim()
  ) {
    return true;
  }
  return Array.from(element.childNodes).some(node =>
    node instanceof Element
      ? node.getAttribute('aria-hidden') !== 'true' &&
        node.tagName !== 'FIGURE' &&
        ((node instanceof HTMLImageElement && !!node.alt.trim()) ||
          hasName(node))
      : !!(node.textContent as string).trim()
  );
}

/** Text a key typed into a field is that field's, not the viewer's. */
const isTextEntry = (target: EventTarget) =>
  (target as Element).matches(
    'input, textarea, select, [contenteditable]:not([contenteditable="false"])'
  );

const ZoomInIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-5-5M11 8v6M8 11h6" />
  </svg>
);

const ZoomOutIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-5-5M8 11h6" />
  </svg>
);

/**
 * An arrow pointing left, turned `turn` degrees clockwise, for a pan button.
 */
const PanIcon = ({ turn }: { turn: number }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M19 12H5M11 6l-6 6 6 6" transform={`rotate(${turn} 12 12)`} />
  </svg>
);

const ResetZoomIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
  </svg>
);

/** Which ways a zoomed image can still pan. */
interface PanRoom {
  left: boolean;
  up: boolean;
  down: boolean;
  right: boolean;
}

/** How close to a bound, in CSS pixels, a pan counts as at it. */
const EDGE_TOLERANCE = 0.01;

/** Each pan button's move, and the arrow key's that points the same way. */
const PAN_MOVES: Record<keyof PanRoom, [number, number]> = {
  left: [PAN_STEP, 0],
  up: [0, PAN_STEP],
  down: [0, -PAN_STEP],
  right: [-PAN_STEP, 0],
};

/**
 * The pan buttons along the bottom of a zoomed image, left, up, down and
 * right, each moving it as that arrow key does. They go as the image is
 * fitted again, by a key, a zoom button, a double click or the wheel, so
 * focus on one waits on the dialog, as it does when Retry goes.
 */
function PanButtons({
  className,
  names,
  room,
  pan,
  dialogRef,
}: {
  className: string;
  names: { left: string; up: string; down: string; right: string };
  /** Which ways the image can still go. */
  room: PanRoom;
  pan: (dx: number, dy: number) => void;
  dialogRef: React.RefObject<HTMLDivElement | null>;
}) {
  const barRef = useRef<HTMLDivElement | null>(null);
  useClientLayoutEffect(() => {
    const bar = barRef.current!;
    const dialog = dialogRef.current;
    return () => moveFocusOut([bar], dialog, null);
  }, [dialogRef]);
  const button = (way: keyof PanRoom, name: string, turn: number) => (
    <Button
      type="button"
      aria-label={name}
      aria-disabled={!room[way] || undefined}
      // A disabled one still pans: the pan measures again and keeps the
      // image to its edges, so where nothing reports a resize it finds any
      // room the last measure missed, and does nothing where there's none.
      onClick={() => pan(...PAN_MOVES[way])}
    >
      <PanIcon turn={turn} />
    </Button>
  );
  return (
    <div ref={barRef} className={className}>
      <Buttons>
        {button('left', names.left, 0)}
        {button('up', names.up, 90)}
        {button('down', names.down, 270)}
        {button('right', names.right, 180)}
      </Buttons>
    </div>
  );
}

/**
 * A button around a thumbnail, or a line of text, that opens the viewer at its `index`.
 *
 * @function
 * @param {LightboxTriggerProps} props - Props for the trigger.
 * @param {React.Ref} ref - Forwarded ref to the element `as` renders.
 * @returns {JSX.Element} The rendered button.
 */
export const LightboxTrigger = forwardRef(function LightboxTrigger(
  triggerProps: LightboxTriggerProps,
  ref: React.Ref<HTMLElement>
) {
  const {
    as: Component = 'button',
    index,
    className,
    children,
    onClick,
    // Kept from the helper classes, which read `color` as a text color: it
    // belongs to a component `as`, as Button's `color="link"` does.
    color,
    ...props
  } = triggerProps as LightboxTriggerImplProps;
  const lightbox = useContext(LightboxContext);
  const { bulmaHelperClasses, rest } = useBulmaClasses(props);
  const triggerClass = usePrefixedClassNames('lightbox-trigger');
  const buttonRef = useRef<HTMLElement | null>(null);

  const setRefs = useCallback(
    (node: HTMLElement | null) => {
      buttonRef.current = node;
      if (typeof ref === 'function') return ref(node);
      if (ref) {
        (ref as React.MutableRefObject<HTMLElement | null>).current = node;
      }
      return undefined;
    },
    [ref]
  );

  if (!lightbox) {
    warnOnce(
      'Lightbox.Trigger:outside',
      '[bestax-bulma] <Lightbox.Trigger> is outside a <Lightbox>, so it ' +
        'opens nothing. Put it inside the Lightbox whose items it opens.'
    );
  }

  // Its content is its name, and a thumbnail with `alt=""` leaves it
  // nameless. Checked after each commit, since the content can change.
  useEffect(() => {
    // An `as` component that keeps its ref, or hands back a handle of its
    // own, leaves no element to check.
    const button = buttonRef.current;
    if (isDev() && button instanceof Element && !hasName(button)) {
      warnOnce(
        'Lightbox.Trigger:no-name',
        '[bestax-bulma] <Lightbox.Trigger> has no accessible name. Give ' +
          'the image inside it an alt, or the button some text or an ' +
          'aria-label. An image inside a <figure>, which a ratio Image ' +
          'renders, doesn\'t name a button, so give that Image as="div".'
      );
    }
  });

  return (
    <Component
      ref={setRefs}
      className={classNames(triggerClass, bulmaHelperClasses, className)}
      aria-haspopup="dialog"
      {...rest}
      // Never on an element, where it would be HTML's presentational
      // attribute, even from a caller the types don't check.
      {...(typeof Component === 'string' ? {} : { color })}
      // A component such as Button renders a <button> too, and needs the
      // type as much, so a trigger in a form doesn't submit it.
      {...(Component === 'button' || typeof Component !== 'string'
        ? { type: buttonType(rest.type) }
        : {})}
      onClick={(event: React.MouseEvent<HTMLElement>) => {
        onClick?.(event);
        if (event.defaultPrevented || !lightbox) return;
        // Safari doesn't focus a button that's clicked, and the viewer hands
        // focus back to whatever had it when it opened.
        event.currentTarget.focus({ preventScroll: true });
        lightbox.openAt(index);
      }}
    >
      {children}
    </Component>
  );
}) as LightboxTriggerComponent;

LightboxTrigger.displayName = 'Lightbox.Trigger';

/** What the viewer takes from the Lightbox around it. */
interface LightboxViewerProps extends Omit<
  LightboxProps,
  | 'items'
  | 'children'
  | 'open'
  | 'defaultOpen'
  | 'onOpenChange'
  | 'value'
  | 'defaultValue'
  | 'onChange'
> {
  items: LightboxItem[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

/**
 * The open viewer: a modal dialog showing one image, mounted only while the
 * Lightbox is open, so each opening starts fitted.
 *
 * @function
 * @param {LightboxViewerProps} props - The Lightbox's props and its state.
 * @returns {JSX.Element} The rendered dialog.
 */
const LightboxViewer = forwardRef<HTMLDivElement, LightboxViewerProps>(
  function LightboxViewer(
    {
      items,
      index,
      onIndexChange,
      onClose,
      repeat,
      zoomable = true,
      maxZoom = 3,
      panButtons = false,
      closeOnEscape = true,
      closeOnClickOutside = true,
      portal = true,
      ariaLabel = 'Image viewer',
      labels,
      className,
      onKeyDown,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      ...props
    },
    ref
  ) {
    const count = items.length;
    const item = items[index];
    const limit = Math.max(1, Number.isFinite(maxZoom) ? maxZoom : 3);
    const formatNumber = useNumberFormat();
    const number = (value: number) =>
      formatNumber ? formatNumber(value) : String(value);
    const words = {
      close: labels?.close || 'Close',
      previous: labels?.previous || 'Previous image',
      next: labels?.next || 'Next image',
      zoomIn: labels?.zoomIn || 'Zoom in',
      zoomOut: labels?.zoomOut || 'Zoom out',
      resetZoom: labels?.resetZoom || 'Reset zoom',
      panLeft: labels?.panLeft || 'Pan left',
      panRight: labels?.panRight || 'Pan right',
      panUp: labels?.panUp || 'Pan up',
      panDown: labels?.panDown || 'Pan down',
      loading: labels?.loading || 'Loading image',
      loadError: labels?.loadError || "This image didn't load.",
      retry: labels?.retry || 'Retry',
      progress:
        labels?.progress ??
        ((current: number, total: number) =>
          `Image ${number(current)} of ${number(total)}`),
    };

    const reducedMotion = usePrefersReducedMotion();
    const hydrated = useIsHydrated();

    const rootRef = useRef<HTMLDivElement | null>(null);
    const setRoot = useCallback(
      (node: HTMLDivElement | null) => {
        rootRef.current = node;
        if (typeof ref === 'function') return ref(node);
        if (ref) {
          (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
        }
        return undefined;
      },
      [ref]
    );
    const [image, setImage] = useState<HTMLImageElement | null>(null);

    // The image shown and how it's doing. `leaving` is the image before it,
    // kept on screen while the new one loads and then faded out over it. The
    // fades are CSS animations, which start when the stylesheet's selector
    // first matches, even for an image that was already loaded, where a
    // transition wouldn't run.
    const [shown, setShown] = useState({ index, item });
    const [status, setStatus] = useState<
      'loading' | 'slow' | 'loaded' | 'error'
    >('loading');
    const [attempt, setAttempt] = useState(0);
    const [leaving, setLeaving] = useState<LightboxItem>();
    const [view, setView] = useState<View>(FITTED);
    const zoomed = view.zoom > 1;
    // The view as last set, for a gesture to go on from: pointer events can
    // arrive faster than React renders.
    const viewRef = useRef(view);
    useClientLayoutEffect(() => {
      viewRef.current = view;
    });
    const updateView = (next: (current: View) => View) => {
      viewRef.current = next(viewRef.current);
      setView(viewRef.current);
    };

    // A move starts the new image fitted and loading, and so does another
    // image at the same index after `items` changes. Adjusted while rendering,
    // React's pattern for state that follows a prop, so the old zoom or load
    // state never paints on the new image.
    if (
      shown.index !== index ||
      shown.item.src !== item.src ||
      shown.item.srcSet !== item.srcSet
    ) {
      setShown({ index, item });
      setLeaving(
        reducedMotion ? undefined : status === 'loaded' ? shown.item : leaving
      );
      setStatus('loading');
      setAttempt(0);
      setView(FITTED);
    }

    // A failed image has no zoom to keep. A new `sizes` alone keeps the
    // zoom, and the image it picks can fail.
    const fail = () => {
      setStatus('error');
      setLeaving(undefined);
      setView(FITTED);
    };

    // An image the server rendered loads or fails before hydration, so its
    // event comes before React listens for it. A broken image is complete
    // and has no size, and so is a loaded SVG with none of its own, so
    // `decode()` tells those two apart.
    useClientLayoutEffect(() => {
      if (!image?.complete) return undefined;
      if (image.naturalWidth > 0) {
        setStatus('loaded');
        return undefined;
      }
      let live = true;
      image.decode().then(
        () => live && setStatus('loaded'),
        () => {
          if (!live) return;
          setStatus('error');
          setLeaving(undefined);
          setView(FITTED);
        }
      );
      return () => {
        live = false;
      };
    }, [image]);

    // The Loader shows only for an image that takes a while.
    useEffect(() => {
      if (status !== 'loading') return undefined;
      // Cleared by any change of status, so it only fires on a load still
      // under way.
      const timer = setTimeout(() => {
        setStatus('slow');
        setLeaving(undefined);
      }, LOADER_DELAY);
      return () => clearTimeout(timer);
    }, [status, shown, attempt]);

    // The images either side, fetched ahead so a move shows them at once.
    // With `repeat` and two images, both sides are the one other image, so
    // the indexes are deduplicated and it's fetched once.
    const neighbours = Array.from(
      new Set(
        [index - 1, index + 1].map(i => (repeat ? (i + count) % count : i))
      )
    )
      .filter(i => i >= 0 && i < count && i !== index)
      .map(i => items[i]);
    // None, one or two of them, in no particular order.
    const [firstNeighbour, secondNeighbour] = neighbours;
    const firstSrc = firstNeighbour?.src;
    const firstSrcSet = firstNeighbour?.srcSet;
    const firstSizes = firstNeighbour?.sizes;
    const secondSrc = secondNeighbour?.src;
    const secondSrcSet = secondNeighbour?.srcSet;
    const secondSizes = secondNeighbour?.sizes;
    useEffect(() => {
      const fetchAhead = (src?: string, srcSet?: string, sizes?: string) => {
        if (!src) return;
        const img = document.createElement('img');
        if (sizes) img.sizes = sizes;
        if (srcSet) img.srcset = srcSet;
        img.src = src;
      };
      fetchAhead(firstSrc, firstSrcSet, firstSizes);
      fetchAhead(secondSrc, secondSrcSet, secondSizes);
    }, [
      firstSrc,
      firstSrcSet,
      firstSizes,
      secondSrc,
      secondSrcSet,
      secondSizes,
    ]);

    // The status line, written a moment after it changes, so a quick run of
    // moves is read once. It's written on opening too, which says which image
    // the viewer opened at.
    const progress = words.progress(index + 1, count);
    const position = item.alt ? `${progress}: ${item.alt}` : progress;
    // A failed image's line says which image failed too, so a move from one
    // failed image to another still changes it.
    const message =
      status === 'error' ? `${words.loadError} ${position}` : position;
    const [said, setSaid] = useState('');
    useEffect(() => {
      const timer = setTimeout(() => setSaid(message), STATUS_DELAY);
      return () => clearTimeout(timer);
    }, [message]);

    // ---- Moving -------------------------------------------------------------

    const canPrev = repeat ? count > 1 : index > 0;
    const canNext = repeat ? count > 1 : index < count - 1;
    const go = (next: number) => {
      if (next !== index) onIndexChange(next);
    };
    const step = (delta: 1 | -1) => {
      if (delta < 0 ? !canPrev : !canNext) return;
      go((index + delta + count) % count);
    };
    const isRtl = (element: Element) =>
      getComputedStyle(element).direction === 'rtl';

    const swipe = useSwipe<HTMLElement>({
      enabled: !zoomed,
      vertical: true,
      onSwipe: direction => {
        if (direction === 'down') {
          onClose();
        } else if (direction !== 'up') {
          // A swipe left brings the next image in from the right, and right
          // to left the other way round.
          const forward = isRtl(rootRef.current as HTMLDivElement)
            ? 'right'
            : 'left';
          step(direction === forward ? 1 : -1);
        }
      },
    });

    // ---- Zooming and panning --------------------------------------------------

    // Zoom waits for the image: a loading one has no size to zoom, and a
    // failed one isn't there.
    const canZoom = zoomable && status === 'loaded';

    // Only called with an image on screen: every way to zoom or pan checks
    // `canZoom` first, and a pan needs a zoom.
    const [measured, setMeasured] = useState<Geometry | null>(null);
    const geometry = () => {
      const g = measure(
        image as HTMLImageElement,
        rootRef.current as HTMLDivElement
      );
      // Kept for the pan buttons, which read which ways the image can still
      // go from it: every pan and zoom measures before it moves the view. An
      // unchanged measure keeps the one stored, so it renders nothing.
      setMeasured(previous =>
        previous && sameGeometry(previous, g) ? previous : g
      );
      return g;
    };

    /** Zooms to `zoom`, kept within the limits, about the viewer's centre. */
    const zoomTo = (next: (zoom: number) => number) => {
      if (!canZoom) return;
      const g = geometry();
      updateView(v =>
        zoomView(
          v,
          clamp(next(v.zoom), 1, limit),
          g.viewWidth / 2,
          g.viewHeight / 2,
          g,
          true
        )
      );
    };
    const zoomIn = () => zoomTo(zoom => zoom * ZOOM_STEP);
    const zoomOut = () => zoomTo(zoom => zoom / ZOOM_STEP);
    const resetZoom = () => updateView(() => FITTED);

    /** A double click or tap: fitted to 2x at the pointer, and back. */
    const toggleZoomAt = (clientX: number, clientY: number) => {
      const g = geometry();
      updateView(v =>
        v.zoom > 1
          ? FITTED
          : zoomView(
              v,
              Math.min(DOUBLE_ZOOM, limit),
              clientX - g.left,
              clientY - g.top,
              g,
              true
            )
      );
    };

    // The pan buttons show while zoomed, and say which ways the image can
    // still go, from the bounds a pan is kept to, so one that would do
    // nothing is aria-disabled. A zoom always measures first.
    const showPan = canZoom && panButtons && zoomed && measured !== null;

    const pan = (dx: number, dy: number) => {
      const g = geometry();
      updateView(v =>
        fitView({ ...v, x: v.x + dx, y: v.y + dy, animate: true }, g)
      );
    };

    // The wheel zooms at the pointer. A listener of its own, since React's
    // wheel handlers are passive and can't stop the page from zooming too.
    const handleWheel = useLatestRef((event: WheelEvent) => {
      const g = geometry();
      const lines = event.deltaMode === 1 ? 16 : 1;
      const delta = clamp(event.deltaY * lines, -100, 100);
      updateView(v =>
        zoomView(
          v,
          clamp(v.zoom * Math.exp(-delta / 300), 1, limit),
          event.clientX - g.left,
          event.clientY - g.top,
          g,
          false
        )
      );
    });
    useEffect(() => {
      if (!canZoom) return undefined;
      const target = image as HTMLImageElement;
      const onWheel = (event: WheelEvent) => {
        event.preventDefault();
        handleWheel.current(event);
      };
      target.addEventListener('wheel', onWheel, { passive: false });
      return () => target.removeEventListener('wheel', onWheel);
    }, [image, canZoom, handleWheel]);

    // Pointers on the image: one pans a zoomed image, two pinch. The first
    // has to land on the image; the second can land anywhere in the viewer.
    const pointersRef = useRef(new Map<number, { x: number; y: number }>());
    const gestureRef = useRef<
      | {
          kind: 'pan';
          x: number;
          y: number;
          from: View;
          geometry: Geometry;
        }
      | {
          kind: 'pinch';
          distance: number;
          x: number;
          y: number;
          from: View;
          geometry: Geometry;
        }
      | null
    >(null);
    const tapRef = useRef<{ x: number; y: number } | null>(null);
    const lastTapRef = useRef<{ x: number; y: number; time: number } | null>(
      null
    );
    const lastPointerTypeRef = useRef('');

    const startPan = (x: number, y: number) => {
      gestureRef.current = {
        kind: 'pan',
        x,
        y,
        from: viewRef.current,
        geometry: geometry(),
      };
    };

    /** A pinch between the first two pointers, from the view as it is. */
    const startPinch = () => {
      const g = geometry();
      const [a, b] = Array.from(pointersRef.current.values());
      gestureRef.current = {
        kind: 'pinch',
        distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        x: (a.x + b.x) / 2 - g.left,
        y: (a.y + b.y) / 2 - g.top,
        from: viewRef.current,
        geometry: g,
      };
    };

    const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
      onPointerDown?.(event);
      lastPointerTypeRef.current = event.pointerType;
      // A second finger is a pinch, never a swipe, whether or not anything
      // zooms, and wherever in the viewer it lands.
      if (!event.isPrimary) swipe.cancel();
      if (!canZoom || event.defaultPrevented) return;
      const onImage = event.target === image;
      if (!onImage && pointersRef.current.size === 0) return;
      pointersRef.current.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
      });

      // Two or more is a pinch, between the first two.
      if (pointersRef.current.size > 1) {
        tapRef.current = null;
        swipe.cancel();
        startPinch();
      } else {
        tapRef.current = { x: event.clientX, y: event.clientY };
        if (zoomed) {
          // So the pan follows a mouse that leaves the image.
          (event.target as Element).setPointerCapture(event.pointerId);
          startPan(event.clientX, event.clientY);
        }
      }
    };

    const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
      onPointerMove?.(event);
      const point = pointersRef.current.get(event.pointerId);
      if (!point) return;
      point.x = event.clientX;
      point.y = event.clientY;
      if (
        tapRef.current &&
        Math.hypot(
          event.clientX - tapRef.current.x,
          event.clientY - tapRef.current.y
        ) > TAP_SLOP
      ) {
        tapRef.current = null;
      }

      const current = gestureRef.current;
      if (current?.kind === 'pinch') {
        const [a, b] = Array.from(pointersRef.current.values());
        const g = current.geometry;
        const zoom = clamp(
          (current.from.zoom * Math.hypot(a.x - b.x, a.y - b.y)) /
            current.distance,
          1,
          limit
        );
        // The point of the image under the pinch's start stays between the
        // fingers, so they can pan as they pinch.
        const midX = (a.x + b.x) / 2 - g.left;
        const midY = (a.y + b.y) / 2 - g.top;
        const imageX = (current.x - g.cx - current.from.x) / current.from.zoom;
        const imageY = (current.y - g.cy - current.from.y) / current.from.zoom;
        updateView(() =>
          fitView(
            {
              zoom,
              x: midX - g.cx - imageX * zoom,
              y: midY - g.cy - imageY * zoom,
              animate: false,
            },
            g
          )
        );
      } else if (current) {
        updateView(() =>
          fitView(
            {
              ...current.from,
              x: current.from.x + event.clientX - current.x,
              y: current.from.y + event.clientY - current.y,
              animate: false,
            },
            current.geometry
          )
        );
      }
    };

    const handlePointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
      if (!pointersRef.current.delete(event.pointerId)) return;
      const wasPinch = gestureRef.current?.kind === 'pinch';
      gestureRef.current = null;
      if (wasPinch) {
        if (viewRef.current.zoom < SNAP_ZOOM) {
          updateView(() => FITTED);
        } else {
          // A finger left down after a pinch carries on as a pan.
          const [point] = Array.from(pointersRef.current.values());
          startPan(point.x, point.y);
        }
      }

      // Two quick taps in the same place zoom, the touch screen's double click.
      if (
        event.type === 'pointerup' &&
        event.pointerType === 'touch' &&
        tapRef.current
      ) {
        const previous = lastTapRef.current;
        if (
          previous &&
          event.timeStamp - previous.time < DOUBLE_TAP_TIME &&
          Math.hypot(event.clientX - previous.x, event.clientY - previous.y) <
            DOUBLE_TAP_SLOP
        ) {
          lastTapRef.current = null;
          toggleZoomAt(event.clientX, event.clientY);
        } else {
          lastTapRef.current = {
            x: event.clientX,
            y: event.clientY,
            time: event.timeStamp,
          };
        }
      }
      tapRef.current = null;
    };

    // A zoomed view keeps to the edges measured as a gesture starts, so a
    // viewer that changes size on its own, as when the window is resized or
    // a phone turns, measures again. The view is kept within the new edges
    // at once, the pan buttons follow, and a gesture under way goes on from
    // where it is, within them.
    const refit = useLatestRef(() => {
      const g = geometry();
      const v = viewRef.current;
      const kept = fitView(v, g);
      if (kept.x !== v.x || kept.y !== v.y) {
        updateView(() => ({ ...kept, animate: false }));
      }
      const current = gestureRef.current;
      if (current && !sameGeometry(current.geometry, g)) {
        if (current.kind === 'pinch') {
          startPinch();
        } else {
          const [point] = Array.from(pointersRef.current.values());
          startPan(point.x, point.y);
        }
      }
    });
    useEffect(() => {
      if (!canZoom || !zoomed || typeof ResizeObserver === 'undefined') {
        return undefined;
      }
      // The image too, whose fitted size can change on its own.
      const resizes = new ResizeObserver(() => refit.current());
      resizes.observe(rootRef.current as HTMLDivElement);
      resizes.observe(image as HTMLImageElement);
      return () => resizes.disconnect();
    }, [canZoom, zoomed, image, refit]);

    // ---- Keys -----------------------------------------------------------------

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        // A key from content React portals elsewhere, such as a popover's,
        // is that content's.
        !event.currentTarget.contains(event.target as Node) ||
        isTextEntry(event.target)
      ) {
        return;
      }
      const forward = isRtl(event.currentTarget) ? -1 : 1;
      // The arrows pan a zoomed image that can zoom, and otherwise left and
      // right step, as when `zoomable` turns off on a zoomed one.
      const panning = zoomed && canZoom;
      switch (event.key) {
        case 'ArrowLeft':
          if (panning) pan(...PAN_MOVES.left);
          else step(forward === 1 ? -1 : 1);
          break;
        case 'ArrowRight':
          if (panning) pan(...PAN_MOVES.right);
          else step(forward === 1 ? 1 : -1);
          break;
        case 'ArrowUp':
        case 'ArrowDown':
          if (!panning) return;
          pan(...PAN_MOVES[event.key === 'ArrowUp' ? 'up' : 'down']);
          break;
        case 'Home':
          go(0);
          break;
        case 'End':
          go(count - 1);
          break;
        case '+':
        case '=':
        case '-':
        case '0':
          if (!canZoom) return;
          if (event.key === '0') resetZoom();
          else if (event.key === '-') zoomOut();
          else zoomIn();
          break;
        default:
          return;
      }
      event.preventDefault();
    };

    // ---- Loading ----------------------------------------------------------------

    const retry = () => {
      setAttempt(n => n + 1);
      setStatus('loading');
      // Cleared, so a Retry that fails again is announced again.
      setSaid('');
      // The Retry button goes with the error, so focus waits on the dialog.
      (rootRef.current as HTMLDivElement).focus();
    };

    // ---- Rendering --------------------------------------------------------------

    const rootClass = usePrefixedClassNames('lightbox', {
      'is-zoomed': zoomed,
    });
    const toolbarClass = usePrefixedClassNames('lightbox-toolbar');
    const panClass = usePrefixedClassNames('lightbox-pan');
    const progressClass = usePrefixedClassNames('lightbox-progress');
    const figureClass = usePrefixedClassNames('lightbox-figure');
    const imageClass = usePrefixedClassNames('lightbox-image');
    const loadingClass = usePrefixedClassNames('is-loading');
    const leavingClass = usePrefixedClassNames('lightbox-image', 'is-leaving');
    const captionClass = usePrefixedClassNames('lightbox-caption');
    const startsSwipe = (target: EventTarget) =>
      !(target as Element).closest(
        `button, a, input, select, textarea, .${captionClass}`
      );
    const errorClass = usePrefixedClassNames('lightbox-error');
    const previousClass = usePrefixedClassNames('lightbox-arrow', 'is-prev');
    const nextClass = usePrefixedClassNames('lightbox-arrow', 'is-next');

    const imageStyle: React.CSSProperties | undefined = zoomed
      ? {
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
          transition: view.animate ? undefined : 'none',
        }
      : view.animate
        ? undefined
        : { transition: 'none' };
    const figureStyle: React.CSSProperties | undefined = swipe.isSwiping
      ? {
          // A swipe up doesn't go anywhere, so the image doesn't follow it.
          transform: `translate(${swipe.offsetX}px, ${Math.max(0, swipe.offsetY)}px)`,
          transition: 'none',
        }
      : undefined;

    return (
      <Modal
        ref={setRoot}
        isActive
        onClose={onClose}
        closeOnEscape={closeOnEscape}
        portal={portal}
        className={classNames(rootClass, className)}
        aria-label={ariaLabel}
        {...props}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={event => {
          onPointerUp?.(event);
          handlePointerEnd(event);
        }}
        onPointerCancel={event => {
          onPointerCancel?.(event);
          handlePointerEnd(event);
        }}
      >
        <Modal.Background onClick={closeOnClickOutside ? onClose : undefined} />
        <Modal.Close variant="floating" size="large" aria-label={words.close} />
        <div className={toolbarClass}>
          {count > 1 && (
            <bdi className={progressClass} aria-hidden="true">
              {`${number(index + 1)} / ${number(count)}`}
            </bdi>
          )}
          {zoomable && (
            <Buttons>
              <Button
                type="button"
                aria-label={words.zoomOut}
                aria-disabled={!zoomed || undefined}
                onClick={zoomOut}
              >
                <ZoomOutIcon />
              </Button>
              <Button
                type="button"
                aria-label={words.zoomIn}
                aria-disabled={!canZoom || view.zoom >= limit || undefined}
                onClick={zoomIn}
              >
                <ZoomInIcon />
              </Button>
              <Button
                type="button"
                aria-label={words.resetZoom}
                aria-disabled={!zoomed || undefined}
                onClick={resetZoom}
              >
                <ResetZoomIcon />
              </Button>
            </Buttons>
          )}
        </div>
        <Modal.Content>
          <Figure
            className={figureClass}
            style={figureStyle}
            // A swipe starts on the image or a failed image's message, so
            // the caption keeps its text selection and Retry and links
            // their focus.
            {...swipe.handlers}
            onMouseDown={event => {
              if (startsSwipe(event.target)) swipe.handlers.onMouseDown(event);
            }}
            onTouchStart={event => {
              // A second finger is a pinch, not a swipe.
              if (event.touches.length > 1) swipe.cancel();
              else if (startsSwipe(event.target)) {
                swipe.handlers.onTouchStart(event);
              }
            }}
          >
            {status !== 'error' && (
              <img
                // The index as well as the file: a move between two items
                // with the same file still makes a new element, whose load
                // event clears the Loader.
                key={`${index}-${item.src}-${item.srcSet}-${attempt}`}
                ref={setImage}
                className={classNames(
                  imageClass,
                  hydrated && status !== 'loaded' && loadingClass
                )}
                src={item.src}
                srcSet={item.srcSet}
                sizes={item.sizes}
                alt={item.alt}
                draggable={false}
                style={imageStyle}
                onLoad={() => setStatus('loaded')}
                onError={fail}
                onDoubleClick={event => {
                  // A touch screen's double tap is handled as it lands.
                  if (canZoom && lastPointerTypeRef.current !== 'touch') {
                    toggleZoomAt(event.clientX, event.clientY);
                  }
                }}
              />
            )}
            {/* Over the new image, so it fades out as that one fades in. The
                stylesheet starts both once the new image has loaded. */}
            {leaving && (
              <img
                className={leavingClass}
                src={leaving.src}
                srcSet={leaving.srcSet}
                sizes={leaving.sizes}
                alt=""
                aria-hidden="true"
                draggable={false}
                onAnimationEnd={() => setLeaving(undefined)}
              />
            )}
            {status === 'slow' && <Loader ariaLabel={words.loading} />}
            {status === 'error' && (
              <div className={errorClass}>
                <p>{words.loadError}</p>
                {item.alt && <p>{item.alt}</p>}
                <Button type="button" onClick={retry}>
                  {words.retry}
                </Button>
              </div>
            )}
            {item.caption ? (
              <Figure.Caption className={captionClass}>
                {item.caption}
              </Figure.Caption>
            ) : null}
          </Figure>
        </Modal.Content>
        {count > 1 && (
          <>
            <Button
              type="button"
              className={previousClass}
              aria-label={words.previous}
              aria-disabled={!canPrev || undefined}
              onClick={() => step(-1)}
            >
              <ChevronPrevIcon />
            </Button>
            <Button
              type="button"
              className={nextClass}
              aria-label={words.next}
              aria-disabled={!canNext || undefined}
              onClick={() => step(1)}
            >
              <ChevronNextIcon />
            </Button>
          </>
        )}
        {showPan && (
          <PanButtons
            className={panClass}
            names={{
              left: words.panLeft,
              up: words.panUp,
              down: words.panDown,
              right: words.panRight,
            }}
            room={panRoomOf(view, measured)}
            pan={pan}
            dialogRef={rootRef}
          />
        )}
        <div role="status" aria-live="polite" style={visuallyHidden}>
          {said}
        </div>
      </Modal>
    );
  }
);

/**
 * The `Lightbox` component shows a set of images one at a time in a modal viewer, with previous and next, a counter, captions and zoom, opened from the `Lightbox.Trigger` buttons you place.
 *
 * It renders its children where it stands, with no wrapper, and the
 * viewer only while it's open, into a portal by default. The viewer is a
 * `Modal`: focus moves to its close button, Tab stays inside, Escape and a
 * click on the background close it, and focus goes back to the trigger.
 *
 * @function
 * @param {LightboxProps} props - Props for the Lightbox component.
 * @param {React.Ref<HTMLDivElement>} ref - Forwarded ref to the viewer's `.modal` element, `null` while it's closed.
 * @returns {JSX.Element} The children, and the viewer while it's open.
 *
 * @example
 * <Lightbox items={photos}>
 *   {photos.map((photo, i) => (
 *     <Lightbox.Trigger key={photo.src} index={i}>
 *       <Image as="div" src={photo.src} alt={photo.alt} size="4by3" />
 *     </Lightbox.Trigger>
 *   ))}
 * </Lightbox>
 */
const LightboxRoot = forwardRef<HTMLDivElement, LightboxProps>(
  (
    {
      items,
      children,
      open: controlledOpen,
      defaultOpen = false,
      onOpenChange,
      value: controlledValue,
      defaultValue = 0,
      onChange,
      repeat = true,
      ...props
    },
    ref
  ) => {
    const [ownOpen, setOwnOpen] = useState(defaultOpen);
    const open = controlledOpen ?? ownOpen;
    const [ownValue, setOwnValue] = useState(defaultValue);
    const count = items.length;

    if (items.some(item => typeof item.alt !== 'string')) {
      warnOnce(
        'Lightbox:no-alt',
        '[bestax-bulma] <Lightbox> has an item with no alt. In a viewer the ' +
          'image is the content, so give each one a text alternative.'
      );
    }

    /** An index as one of the images: rounded, then held to the ends or wrapped. */
    const fit = (value: number) => {
      const whole = Number.isFinite(value) ? Math.trunc(value) : 0;
      return repeat
        ? ((whole % count) + count) % count
        : clamp(whole, 0, count - 1);
    };
    const index = fit(controlledValue ?? ownValue);

    const setOpen = (next: boolean) => {
      if (controlledOpen === undefined) setOwnOpen(next);
      onOpenChange?.(next);
    };
    const setValue = (next: number) => {
      if (controlledValue === undefined) setOwnValue(next);
      onChange?.(next);
    };

    // Read when a trigger is pressed, so the context stays the same object
    // and the triggers don't re-render with every change here.
    const openAt = useLatestRef((at: number) => {
      if (!count) return;
      setValue(fit(at));
      if (!open) setOpen(true);
    });

    // When the images run out while it's open, it closes the way a user's
    // close does, so an uncontrolled viewer doesn't open again by itself when
    // they return. Only on the drop to none, so a viewer that opens before its
    // images arrive (a deep link, or `defaultOpen` over data still loading)
    // stays open for them.
    const closeEmpty = useLatestRef(() => setOpen(false));
    const countRef = useRef(count);
    useEffect(() => {
      const had = countRef.current;
      countRef.current = count;
      if (open && had > 0 && count === 0) closeEmpty.current();
    }, [open, count, closeEmpty]);
    const context = useMemo<LightboxContextValue>(
      () => ({ openAt: at => openAt.current(at) }),
      [openAt]
    );

    return (
      <LightboxContext.Provider value={context}>
        {children}
        {open && count > 0 && (
          <LightboxViewer
            {...props}
            ref={ref}
            items={items}
            repeat={repeat}
            index={index}
            onIndexChange={setValue}
            onClose={() => setOpen(false)}
          />
        )}
      </LightboxContext.Provider>
    );
  }
);

LightboxRoot.displayName = 'Lightbox';

export const Lightbox = withSubComponents(
  LightboxRoot,
  { Trigger: LightboxTrigger },
  'Lightbox'
);

export default Lightbox;
