import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useContext,
  useId,
} from 'react';
import { classNames, usePrefixedClassNames } from '../helpers/classNames';
import { useBulmaClasses, BulmaClassesProps } from '../helpers/useBulmaClasses';
import { warnOnce } from '../helpers/devWarnings';
import { inertProps } from '../helpers/inertProps';
import { usePrefersReducedMotion } from '../helpers/usePrefersReducedMotion';
import { useControlled } from '../helpers/useControlled';
import { CollapsesItemContext } from './collapsesContext';

/**
 * Props for the Collapse component.
 * @extraProp {React.ReactNode} [children] - The collapsible content.
 * @extraProp {string} [className] - Additional CSS classes.
 */
export interface CollapseProps
  extends
    Omit<React.HTMLAttributes<HTMLDivElement>, 'color'>,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /**
   * Controlled open state. If provided, component is controlled, and the
   * trigger only reports through `onOpenChange`. Inside a `Collapses` group, a
   * Collapse that sets `open` stays yours: the group neither overrides it nor
   * closes it when another item opens.
   */
  open?: boolean | undefined;
  /** Initial open state for uncontrolled usage. Ignored inside a `Collapses` group, whose `defaultValue` decides. */
  defaultOpen?: boolean;
  /** Called when the trigger opens the Collapse. Fires only while the Collapse keeps its own state: not when `open` is set, and not when a `Collapses` group manages it. `onOpenChange` reports in every mode. */
  onOpen?: () => void;
  /** Called when the trigger closes the Collapse. Fires only while the Collapse keeps its own state: not when `open` is set, and not when a `Collapses` group manages it. `onOpenChange` reports in every mode. */
  onClose?: () => void;
  /** Called with the state the trigger asks for (`true` to open) each time it is clicked or activated with Enter or Space, in every mode. Pair it with `open` to let the trigger drive a controlled Collapse. */
  onOpenChange?: (open: boolean) => void;
  /**
   * What the clickable header shows. Collapse renders the header itself, as
   * a `div` with `role="button"`, `aria-expanded` and `aria-controls`, so
   * give it text or layout and nothing interactive: a button, a link or a
   * field inside would be a second tab stop with no expanded state, nested in
   * the first.
   */
  trigger?: React.ReactNode;
  /**
   * Animation style, or `false` to disable. When the user's system asks for
   * reduced motion, `fade` and `slide` lose their transition, so the panel
   * opens and closes at once.
   */
  animation?: 'fade' | 'slide' | false;
  /** Position of the trigger relative to content. */
  position?: 'top' | 'bottom';
  /**
   * Custom aria id for accessibility.
   * @defaultValue auto
   */
  ariaId?: string;
  /** Adds a border around the collapse. */
  bordered?: boolean;
  /** Additional classes for the trigger wrapper. */
  triggerClassName?: string;
  /** Additional classes for the content wrapper. */
  contentClassName?: string;
}

/**
 * The `Collapse` component provides an expandable/collapsible content panel.
 *
 * @function
 * @param {CollapseProps} props - Props for the Collapse component.
 * @returns {JSX.Element} The rendered collapse component.
 *
 * @example
 * // Basic uncontrolled collapse
 * <Collapse trigger={<strong>Shipping</strong>}>
 *   <p>Collapsible content here</p>
 * </Collapse>
 *
 * @example
 * // Controlled collapse, driven by its own trigger
 * const [isOpen, setIsOpen] = useState(false);
 * <Collapse open={isOpen} onOpenChange={setIsOpen} trigger={<strong>Toggle</strong>}>
 *   <p>Content</p>
 * </Collapse>
 *
 * @example
 * // With callbacks
 * <Collapse
 *   trigger={<strong>Returns</strong>}
 *   onOpen={() => console.log('Opened!')}
 *   onClose={() => console.log('Closed!')}
 * >
 *   <p>Content</p>
 * </Collapse>
 */
export const Collapse: React.FC<CollapseProps> = ({
  open: controlledOpen,
  defaultOpen = false,
  onOpen,
  onClose,
  onOpenChange,
  trigger,
  animation = 'fade',
  position = 'top',
  ariaId,
  bordered,
  children,
  className,
  triggerClassName,
  contentClassName,
  ...props
}) => {
  const { bulmaHelperClasses, rest } = useBulmaClasses(props);
  const contentRef = useRef<HTMLDivElement>(null);
  // Reduced motion keeps the panel's layout and drops its transition, so it
  // opens and closes at once.
  const reducedMotion = usePrefersReducedMotion();

  // Three possible owners of the open state, in order: the caller when `open`
  // is set, an enclosing Collapses group, and this Collapse itself. A caller's
  // `open` wins over the group, which is how the group leaves such an item
  // alone.
  const isControlled = controlledOpen !== undefined;
  const group = useContext(CollapsesItemContext);
  const groupItem = isControlled ? null : group;
  const [ownOpen, setOwnOpen] = useControlled(controlledOpen, defaultOpen);
  const isOpen = groupItem ? groupItem.open : ownOpen;

  // A group owns the state of the items it manages, so these props do
  // nothing there. That is easy to miss, so development says which ones and
  // what to use instead, once per combination (the way Avatar keys its
  // warning), and `warnOnce` keeps production silent.
  if (groupItem) {
    const ignored = [
      defaultOpen && 'defaultOpen',
      onOpen && 'onOpen',
      onClose && 'onClose',
    ].filter((name): name is string => Boolean(name));
    if (ignored.length > 0) {
      const callbacks = ignored.filter(name => name !== 'defaultOpen');
      warnOnce(
        `Collapse:ignored-in-Collapses:${ignored.join('+')}`,
        `[bestax-bulma] <Collapse ${ignored.join(' ')}> inside <Collapses>: ` +
          [
            ignored.includes('defaultOpen') &&
              `defaultOpen has no effect, because the group decides which ` +
                `items start open. Pass the item's index in the group's ` +
                `defaultValue instead.`,
            callbacks.length > 0 &&
              `${callbacks.join(' and ')} never fire${callbacks.length > 1 ? '' : 's'}, ` +
                `because the group holds the item's open state. Use the ` +
                `item's onOpenChange, or the group's onChange, instead.`,
          ]
            .filter(Boolean)
            .join(' ')
      );
    }
  }

  // Start from the resolved state rather than `defaultOpen`, so an item that
  // mounts open through `open` or a group is not first painted (or rendered
  // on the server) at height 0 under the slide animation.
  const [height, setHeight] = useState<number | 'auto'>(isOpen ? 'auto' : 0);

  // Generate unique ID for accessibility (useId is SSR-safe and stable across
  // renders; works in React 18 and 19).
  const generatedId = useId();
  const uniqueId = ariaId || generatedId;

  // Update height when open state changes (for 'slide' animation)
  useEffect(() => {
    if (!contentRef.current) return undefined;
    if (animation !== 'slide') return undefined;

    // With no transition to run, the render sets the end height itself, and
    // the state follows it, so the panel is at its height, and not at one it
    // had before, when motion is allowed again.
    if (reducedMotion) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- keeps the state in step with the height the render shows
      setHeight(isOpen ? 'auto' : 0);
      return undefined;
    }

    if (isOpen) {
      // Opening: set height to content's scrollHeight
      const contentHeight = contentRef.current.scrollHeight;
      setHeight(contentHeight);

      // After animation completes, set to auto for dynamic content
      const timer = setTimeout(() => {
        setHeight('auto');
      }, 300); // Match CSS transition duration
      return () => clearTimeout(timer);
    } else {
      // Closing: first set to current height, then to 0
      if (height === 'auto') {
        // Read scrollHeight and offsetHeight to capture the current size and
        // force a layout flush, then schedule the height transition to 0.
        // (Reading offsetHeight after assignment is the standard reflow trick;
        // assigning into a state setter avoids a bare expression statement.)
        const currentHeight = contentRef.current.scrollHeight;
        const reflowHeight = contentRef.current.offsetHeight;
        setHeight(Math.max(currentHeight, reflowHeight));
        requestAnimationFrame(() => {
          setHeight(0);
        });
      } else {
        setHeight(0);
      }
    }
    return undefined;
    // `height` is read here but is an output of this effect; re-running when it
    // changes would re-trigger the open/close animation, so it's intentionally
    // excluded from the deps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, animation, reducedMotion]);

  // The trigger reports in every mode, then changes only the state this
  // Collapse owns. `onOpen`/`onClose` belong to that last case alone.
  const handleToggle = useCallback(() => {
    const next = !isOpen;
    onOpenChange?.(next);
    if (isControlled) return;
    if (groupItem) {
      groupItem.setOpen(next);
      return;
    }
    setOwnOpen(next);
    if (next) {
      onOpen?.();
    } else {
      onClose?.();
    }
  }, [
    isOpen,
    isControlled,
    groupItem,
    setOwnOpen,
    onOpenChange,
    onOpen,
    onClose,
  ]);

  // Handle keyboard interaction
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleToggle();
      }
    },
    [handleToggle]
  );

  // Generate Bulma classes
  const collapseClasses = usePrefixedClassNames('collapse', {
    'is-active': isOpen,
    'is-bordered': bordered,
  });

  const combinedClasses = classNames(
    collapseClasses,
    bulmaHelperClasses,
    className
  );
  const combinedTriggerClasses = classNames(
    usePrefixedClassNames('collapse-trigger'),
    triggerClassName
  );
  const combinedContentClasses = classNames(
    usePrefixedClassNames('collapse-content', {
      'is-active': isOpen,
    }),
    contentClassName
  );

  // Content wrapper styles based on animation type
  let contentWrapperStyle: React.CSSProperties;

  if (animation === 'slide') {
    // Under reduced motion it goes straight to its end height, with no
    // measured step between.
    const shown = reducedMotion ? (isOpen ? 'auto' : 0) : height;
    contentWrapperStyle = {
      height: shown === 'auto' ? 'auto' : `${shown}px`,
      overflow: 'hidden',
      transition: reducedMotion ? 'none' : 'height 0.3s ease-in-out',
    };
  } else if (animation === 'fade') {
    contentWrapperStyle = {
      opacity: isOpen ? 1 : 0,
      overflow: 'hidden',
      height: isOpen ? 'auto' : 0,
      transition: reducedMotion ? 'none' : 'opacity 0.3s ease-in-out',
    };
  } else {
    contentWrapperStyle = {
      display: isOpen ? 'block' : 'none',
    };
  }

  const triggerElement = (
    <div
      className={combinedTriggerClasses}
      onClick={handleToggle}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-expanded={isOpen}
      aria-controls={uniqueId}
    >
      {trigger}
    </div>
  );

  const contentElement = (
    <div style={contentWrapperStyle}>
      {/* A closed panel under `fade` or `slide` is only squeezed to height 0,
          so its links and fields would stay in the tab order. `inert` takes
          them out (and from pointer and find-in-page), matching
          `aria-hidden`, and costs the animations nothing. */}
      <div
        ref={contentRef}
        id={uniqueId}
        className={combinedContentClasses}
        aria-hidden={!isOpen}
        {...inertProps(!isOpen)}
      >
        {children}
      </div>
    </div>
  );

  // The group's item context stops here: a Collapse nested in this one's
  // content is not an item of this one's group.
  return (
    <CollapsesItemContext.Provider value={null}>
      <div className={combinedClasses} {...rest}>
        {position === 'bottom' ? (
          <>
            {contentElement}
            {triggerElement}
          </>
        ) : (
          <>
            {triggerElement}
            {contentElement}
          </>
        )}
      </div>
    </CollapsesItemContext.Provider>
  );
};

export default Collapse;
