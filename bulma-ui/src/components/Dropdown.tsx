import React, { forwardRef, useId, useState, useRef, useEffect } from 'react';
import { classNames, usePrefixedClassNames } from '../helpers/classNames';
import { useBulmaClasses, BulmaClassesProps } from '../helpers/useBulmaClasses';
import { withSubComponents } from '../helpers/withSubComponents';
import { getActiveElementInTree, isEventInside } from '../helpers/shadowDom';
import type { ConstrainedPolymorphicComponentWithoutRef } from '../helpers/polymorphic';
import {
  type AnchorOnlyAttributes,
  ANCHOR_ONLY_ATTRS,
  omitAttrs,
} from '../helpers/anchorAttrs';
import { buttonType } from '../helpers/buttonType';
import { enabledMenuItems, useMenuKeys } from '../helpers/useMenuKeys';
import { useLatestRef } from '../helpers/useLatestRef';
import { useMergedRef } from '../helpers/mergeRefs';
import { focusTabStopAfter } from '../helpers/useFocusTrap';
import { useHoverDismiss } from '../helpers/useHoverDismiss';
import { chain } from '../helpers/useHoverOpen';
import { hasText, iconFromProp } from '../helpers/iconGlyph';
import { warnOnce } from '../helpers/devWarnings';

/**
 * Checks if code is running in a browser environment.
 * @deprecated Dropdown's internal SSR guard, exported by accident; it will
 * be removed in the next major. Check `typeof window !== 'undefined' &&
 * typeof document !== 'undefined'` instead.
 * @param win - Window object.
 * @param doc - Document object.
 * @returns {boolean} True if in browser, false otherwise.
 */
export const isBrowser = (win?: typeof window, doc?: typeof document) =>
  typeof win !== 'undefined' && typeof doc !== 'undefined';

/**
 * Props for the Dropdown component.
 * @extraProp {React.Ref<HTMLDivElement>} [ref] - Ref forwarded to the root dropdown element.
 */
export interface DropdownProps
  extends
    Omit<React.HTMLAttributes<HTMLDivElement>, keyof BulmaClassesProps>,
    BulmaClassesProps {
  /**
   * The dropdown button/trigger content. With `icon`, it doesn't show: it
   * names the trigger and the menu instead.
   */
  label: React.ReactNode;
  /**
   * Draws the trigger as an icon-only button, the way `IconButton` draws one:
   * the glyph alone, square, with no caret and no visible label, for a row's
   * "more actions" menu. A string is an `Icon` name, drawn from the icon
   * library `ConfigProvider` sets; an `<Icon>` or any other node is drawn as
   * `IconButton`'s `icon` is. `label` then names the trigger and the menu
   * without showing: it renders in a hidden element that both point at with
   * `aria-labelledby`, so any node that has a name works, a translated one
   * included. A missing `label` or a blank string warns in development. The
   * trigger takes Bulma's default button look. Without `icon`, or with one
   * that draws nothing, such as an empty string, the trigger shows `label`
   * and a caret. Changing `icon` keeps the same trigger element, and focus
   * on it, while `label` moves between the trigger and the hidden element,
   * so a label with state of its own starts over.
   */
  icon?: React.ReactNode;
  /** Dropdown menu items and dividers. */
  children: React.ReactNode;
  /** Additional CSS classes for root. */
  className?: string | undefined;
  /** Additional CSS classes for the dropdown menu. */
  menuClassName?: string;
  /** Whether the dropdown is open (controlled). */
  active?: boolean;
  /** Dropdown menu opens upward. */
  up?: boolean;
  /** Menu is right-aligned. */
  right?: boolean;
  /**
   * Open on hover instead of click. Escape puts away a menu the pointer is
   * showing, and it stays away until the pointer leaves the Dropdown.
   */
  hoverable?: boolean;
  /** Disables the dropdown trigger. */
  disabled?: boolean | undefined;
  /** Callback when dropdown active state changes. */
  onActiveChange?: (active: boolean) => void;
  /** Close dropdown when a menu item is clicked, or activated with Enter or Space. */
  closeOnClick?: boolean;
  /**
   * Root element ID. The trigger gets `<id>-trigger` and the menu `<id>-menu`,
   * which the trigger's `aria-controls` and the menu's `aria-labelledby` point
   * at. With `icon`, the hidden label gets `<id>-label`, and the trigger's and
   * the menu's `aria-labelledby` point at it instead. Without one, the ids
   * come from `useId`.
   */
  id?: React.HTMLAttributes<HTMLElement>['id'];
}

/**
 * The `Dropdown` component provides Bulma's versatile dropdown menu for your Bulma React UI.
 *
 * Down, Enter and Space on the trigger open the menu on its first enabled
 * item, and Up opens it on its last. A click the browser dispatches with no
 * pointer behind it (`detail` 0), as a screen reader's browse mode can send,
 * opens it on its first enabled item too. A pointer's click on the trigger,
 * and a script's `click()`, move no focus into the menu. On the trigger of a
 * menu that's already open, Down and Up move focus to its first and last
 * item. In the menu, the arrow keys, Home and End move between the items,
 * and Enter and Space run the focused one the way a click does. Typing a
 * letter moves to the next item whose text starts with it, skipping disabled
 * ones, and letters typed in quick succession add up to one search. Typing
 * searches once focus is in the menu, so a letter typed on the trigger does
 * nothing. Escape closes the menu and focuses the trigger. Tab closes it and
 * moves focus to the next tab stop after the Dropdown, wrapping inside a
 * focus trap such as Modal's, and Shift+Tab closes it and focuses the
 * trigger. Anything focusable in the menu that isn't an item, such as a
 * field, keeps its own keys apart from Escape and Tab, though an Escape it
 * calls `preventDefault()` on in its own `onKeyDown` stays its own and
 * leaves the menu open. For a panel built around fields, use `Popover`.
 *
 * @function
 * @param {DropdownProps} props - Props for the Dropdown component.
 * @param {React.Ref<HTMLDivElement>} ref - Forwarded ref to the root dropdown element.
 * @returns {JSX.Element} The rendered dropdown.
 * @see {@link https://bulma.io/documentation/components/dropdown/ | Bulma Dropdown documentation}
 */
const DropdownComponent = forwardRef<HTMLDivElement, DropdownProps>(
  function DropdownComponent(
    {
      label,
      icon,
      children,
      className,
      menuClassName,
      active: activeProp,
      up,
      right,
      hoverable,
      disabled,
      onActiveChange,
      closeOnClick = true,
      id,
      onPointerLeave,
      ...props
    },
    ref
  ) {
    const [active, setActive] = useState<boolean>(!!activeProp);
    const dropdownRef = useRef<HTMLDivElement>(null);
    // A `hoverable` menu shows while the pointer is over the Dropdown, through
    // Bulma's `:hover` rule. Escape puts it away without moving the pointer
    // (WCAG 1.4.13, content on hover is dismissible): `is-hoverable` stays off
    // until the pointer leaves.
    const hover = useHoverDismiss(dropdownRef, { enabled: !!hoverable });
    const triggerRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const menuKeys = useMenuKeys();
    const pendingFocusRef = useRef<'first' | 'last' | null>(null);
    // The trigger names the menu and the menu is what it controls, so both
    // need an id whether or not the Dropdown has one.
    const generatedId = useId();
    const baseId = id || generatedId;
    const triggerId = `${baseId}-trigger`;
    const menuId = `${baseId}-menu`;
    // An icon-only trigger shows no label, so the label waits in a hidden
    // element the trigger and the menu are both named by. The menu points at
    // it too, rather than at the trigger: a name reached through
    // `aria-labelledby` doesn't follow a second one.
    const glyph = iconFromProp(icon);
    const iconOnly = glyph !== null;
    const labelId = `${baseId}-label`;
    // Only a label that can't hold a name: a node may get its text later, as
    // a translation does, or name itself another way, as an image's `alt`.
    const blankLabel =
      iconOnly &&
      (label === null ||
        label === undefined ||
        typeof label === 'boolean' ||
        (typeof label === 'string' && !hasText(label)));

    useEffect(() => {
      if (!blankLabel) return;
      warnOnce(
        'Dropdown:icon-unnamed',
        '[bestax-bulma] <Dropdown icon> has a blank label, so its trigger ' +
          'and menu have no accessible name. Pass a label naming the menu ' +
          '("More actions").'
      );
    }, [blankLabel]);

    const setRefs = useMergedRef(dropdownRef, ref);

    const { bulmaHelperClasses, rest } = useBulmaClasses(props);

    // Generate Bulma classes with prefix
    const bulmaClasses = usePrefixedClassNames('dropdown', {
      'is-active': active,
      'is-up': up,
      'is-right': right,
      'is-hoverable': hoverable && !hover.dismissed,
      'is-disabled': disabled,
    });

    const buttonClass = usePrefixedClassNames('button');
    const iconButtonClass = usePrefixedClassNames('icon-button');
    const caretClass = usePrefixedClassNames('icon', 'is-small');

    // Controlled mode support: mirror the controlled `active` prop into local
    // state. This is an intentional external-prop sync (controlled/uncontrolled
    // hybrid); behavior is covered by tests and certified in-browser.
    useEffect(() => {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing to controlled prop
      if (typeof activeProp === 'boolean') setActive(activeProp);
    }, [activeProp]);

    // Read when a click lands outside, so the listener stays put while
    // `onActiveChange` changes identity, as an inline one does on every
    // render of the parent.
    const onActiveChangeRef = useLatestRef(onActiveChange);

    // SSR-safe outside click
    useEffect(() => {
      if (!active) return;

      // Reading `window` or `document` bare throws where neither exists, so
      // the check is `typeof`, as `isBrowser`'s own note recommends.
      /* istanbul ignore next: React DOM runs effects only in a browser */
      if (typeof document === 'undefined') return;

      const handleClick = (e: MouseEvent) => {
        if (!isEventInside(e, dropdownRef.current)) {
          setActive(false);
          onActiveChangeRef.current?.(false);
        }
      };
      document.addEventListener('mousedown', handleClick);
      return () => document.removeEventListener('mousedown', handleClick);
    }, [active, onActiveChangeRef]);

    // A click the browser dispatched with no pointer behind it (`detail` 0,
    // trusted), as a screen reader's browse mode can send, opens the menu on
    // its first item, as Enter does. A pointer's click on the trigger, and a
    // script's, move no focus into the menu.
    const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
      /* istanbul ignore next: guard is enforced by button[disabled] at the DOM level */
      if (disabled) return;

      const newActive = !active;
      if (newActive && e.detail === 0 && e.nativeEvent.isTrusted) {
        pendingFocusRef.current = 'first';
      } else if (newActive && e.detail > 0) {
        // WebKit doesn't focus a button on mouse click; focus the trigger so
        // Escape and the arrow keys still reach it (#3350), without scrolling (#3358).
        e.currentTarget.focus({ preventScroll: true });
      }
      setActive(newActive);
      onActiveChange?.(newActive);
    };

    const handleMenuClick = (e: React.MouseEvent<HTMLDivElement>) => {
      if (closeOnClick) {
        setActive(false);
        onActiveChange?.(false);
        // Closing hides the item that has focus, and the browser drops focus
        // to the page when that happens. Hand it back to the trigger, as
        // Escape does. An item that moved focus somewhere else keeps it there.
        // The menu around this content is what a click between items focuses.
        const menu = e.currentTarget.parentElement as HTMLElement;
        if (menu.contains(getActiveElementInTree(e.currentTarget))) {
          triggerRef.current?.focus();
        }
      }
    };

    const focusEdgeItem = (edge: 'first' | 'last') => {
      const items = enabledMenuItems(menuRef.current as HTMLElement);
      items[edge === 'first' ? 0 : items.length - 1]?.focus();
    };

    // Once the menu shows, forget a search typed just before it last closed,
    // and focus the pending item. The item is unfocusable while
    // `display: none` applies, so this must wait for the `is-active` class to
    // actually land in the DOM.
    useEffect(() => {
      if (!active) return;
      menuKeys.reset();
      if (!pendingFocusRef.current) return;
      focusEdgeItem(pendingFocusRef.current);
      pendingFocusRef.current = null;
    }, [active, menuKeys]);

    const handleTriggerKeyDown = (
      e: React.KeyboardEvent<HTMLButtonElement>
    ) => {
      if (disabled) return;
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          pendingFocusRef.current = 'first';
          if (!active) {
            setActive(true);
            onActiveChange?.(true);
          } else {
            focusEdgeItem('first');
            pendingFocusRef.current = null;
          }
          break;
        case 'ArrowUp':
          e.preventDefault();
          pendingFocusRef.current = 'last';
          if (!active) {
            setActive(true);
            onActiveChange?.(true);
          } else {
            focusEdgeItem('last');
            pendingFocusRef.current = null;
          }
          break;
        case 'Enter':
        case ' ':
          e.preventDefault();
          // A held key sends a keydown per auto-repeat. Running an item hands
          // focus back here, so without this a held Enter would reopen the
          // menu and run whichever item it focused next.
          if (e.repeat) break;
          if (!active) {
            pendingFocusRef.current = 'first';
            setActive(true);
            onActiveChange?.(true);
          } else {
            setActive(false);
            onActiveChange?.(false);
          }
          break;
        case 'Escape':
          // A menu the pointer shows uses the key too, so a Modal around the
          // Dropdown waits for the next one.
          if (hover.shown()) {
            e.preventDefault();
            hover.dismiss();
          }
          if (active) {
            e.preventDefault();
            setActive(false);
            onActiveChange?.(false);
          }
          break;
        default:
          break;
      }
    };

    const handleMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      // Closing is Dropdown's: Escape and Tab close the menu from anywhere in
      // it, a field included, and an empty or all-disabled menu too. Moving
      // between the items, running them and typeahead are the hook's, which
      // acts only while focus is on the menu or one of its items. An Escape
      // something in the menu already used, such as a field's own list
      // closing on it, leaves the menu open for the next one.
      if (e.key === 'Escape') {
        if (e.defaultPrevented) return;
        e.preventDefault();
        if (hover.shown()) hover.dismiss();
        setActive(false);
        onActiveChange?.(false);
        triggerRef.current?.focus();
        return;
      }
      if (e.key === 'Tab') {
        setActive(false);
        onActiveChange?.(false);
        // Closing can hide the items before the browser moves focus, and
        // Firefox then drops focus to the page from one, so focus moves here
        // instead: Shift+Tab to the trigger, and Tab on past the Dropdown.
        // A menu the pointer shows on a `hoverable` Dropdown isn't open and
        // stays shown, so Tab walks its items as the browser does. A Tab
        // something already used, such as a focus trap around the Dropdown
        // wrapping from the last item, keeps the focus it gave.
        if (!active || e.defaultPrevented) return;
        if (e.shiftKey) {
          e.preventDefault();
          triggerRef.current?.focus();
        } else if (focusTabStopAfter(dropdownRef.current as HTMLElement)) {
          e.preventDefault();
        }
        return;
      }

      menuKeys.onKeyDown(e);
    };

    const dropdownClasses = classNames(
      bulmaClasses,
      bulmaHelperClasses,
      className
    );

    return (
      <div
        className={dropdownClasses}
        ref={setRefs}
        id={id}
        data-testid="dropdown-root"
        {...rest}
        onPointerLeave={chain(onPointerLeave, hover.onPointerLeave)}
      >
        <div className={usePrefixedClassNames('dropdown-trigger')}>
          {/* One element for both looks, so changing `icon` keeps it, and
              focus with it. The icon-only look is IconButton's: its class,
              and the glyph alone as the button's one child, which Bulma
              keeps square. */}
          <button
            ref={triggerRef}
            id={triggerId}
            className={
              iconOnly ? classNames(buttonClass, iconButtonClass) : buttonClass
            }
            aria-haspopup="true"
            aria-controls={menuId}
            aria-expanded={active}
            aria-labelledby={iconOnly ? labelId : undefined}
            onClick={handleToggle}
            onKeyDown={handleTriggerKeyDown}
            disabled={disabled}
            type="button"
          >
            {iconOnly ? (
              glyph
            ) : (
              <>
                <span>{label}</span>
                <span className={caretClass} aria-hidden="true">
                  <i className="fas fa-angle-down" />
                </span>
              </>
            )}
          </button>
          {iconOnly && (
            <span id={labelId} hidden>
              {label}
            </span>
          )}
        </div>
        <div
          className={classNames(
            usePrefixedClassNames('dropdown-menu'),
            menuClassName
          )}
          id={menuId}
          ref={menuRef}
          role="menu"
          aria-labelledby={iconOnly ? labelId : triggerId}
          data-testid="dropdown-menu"
          onKeyDown={handleMenuKeyDown}
          // The menu, not its content, takes focus from a click between items,
          // so the menu owns nothing focusable but its items.
          tabIndex={-1}
        >
          <div
            className={usePrefixedClassNames('dropdown-content')}
            onClick={handleMenuClick}
          >
            {children}
          </div>
        </div>
      </div>
    );
  }
);

/**
 * The elements a dropdown item may render as. Bulma's dropdown markup names
 * these three and no others, so `as` is a closed set rather than an open
 * `React.ElementType`.
 */
export type DropdownItemElement = 'a' | 'div' | 'button';

/**
 * The DropdownItem component's own props.
 */
export interface DropdownItemOwnProps extends BulmaClassesProps {
  /**
   * Marks the item as the current one. It adds Bulma's `is-active` class, and
   * `aria-current="true"`, so assistive tech can tell which item is current
   * too. An `aria-current` you pass wins, `false` and `undefined` included,
   * so an item that says its state another way, such as a `menuitemradio`
   * with `aria-checked`, takes `aria-current={false}`.
   */
  active?: boolean;
  /** Additional CSS classes. */
  className?: string | undefined;
  /** Marks the item as disabled; disabled items are skipped during keyboard navigation. Use with `as="button"` for a native disabled control, or pair with `aria-disabled` on a link. */
  disabled?: boolean | undefined;
  /** Item content. */
  children?: React.ReactNode;
}

/**
 * Props for the DropdownItem component. Everything the item does not own
 * follows `as`: `href`, `target` and `rel` under the default `'a'`, `type` and
 * `form` under `'button'`, and the shared HTML attributes under any of them.
 *
 * Pinning these to `React.HTMLAttributes<HTMLElement>` instead — which is what
 * this type did before — rejected `href` on an anchor and `type` on a button,
 * both of which have always worked at runtime. Same defect as #641, in the
 * narrower shape a constrained `as` takes.
 *
 * **Name the tag you mean.** The type parameter defaults to the whole union, not
 * to the rendered element, so bare `DropdownItemProps` keeps accepting
 * `{ as: 'div' }` the way it always has. The cost is that it is not
 * distributive: `Omit` over a union keeps only the shared keys, so the bare
 * alias carries no `href` even though the component takes one under `as="a"`.
 * Write `DropdownItemProps<'a'>` for the anchor's props. That is the #667 alias
 * limitation Button carries, labelled next-major because closing it is
 * source-breaking, and pinned for this component in
 * `__typetests__/polymorphic.tsx`; the component itself is unaffected.
 */
export type DropdownItemProps<
  T extends DropdownItemElement = DropdownItemElement,
> = DropdownItemOwnProps &
  Omit<React.ComponentPropsWithoutRef<T>, keyof DropdownItemOwnProps | 'as'> & {
    /**
     * The element type to render.
     *
     * `'button'` renders `type="button"` unless you pass `type="submit"` or `type="reset"`, so
     * an item inside a form does not submit it.
     */
    as?: T | undefined;
  };

/**
 * The anchor's attributes, minus the one a `<button>` legitimately takes.
 *
 * `type` stays: `as="button"` is a supported form and `type="submit"` is valid
 * there, so stripping it would remove a working attribute. A `<div>` takes no
 * `type`, so it gets the whole `ANCHOR_ONLY_ATTRS` set instead. The set is
 * chosen by the rendered tag because that is where the reason lives (#692).
 *
 * Neither set withholds `rel`, which `Level.Item` does: React declares `rel` on
 * `HTMLAttributes` for every element, so withholding it would diverge from
 * React's own typing, the call #641 recorded for `Navbar.Link`. Level
 * withholds it anyway, because it always has.
 */
const STRIP_FROM_BUTTON: Readonly<
  Record<Exclude<keyof AnchorOnlyAttributes, 'type'>, true>
> = (() => {
  const { type: _type, ...rest } = ANCHOR_ONLY_ATTRS;
  return rest;
})();

/**
 * The shape the implementation destructures. The public contract is the generic
 * `DropdownItemProps<T>` above — the body cannot see through `T`.
 */
type DropdownItemImplProps = DropdownItemOwnProps & {
  as?: DropdownItemElement;
};

/**
 * Bulma Dropdown item.
 *
 * @function
 * @param {DropdownItemProps} props - Props for the DropdownItem component.
 * @returns {JSX.Element} The rendered dropdown item.
 */
export const DropdownItem = ((itemProps: DropdownItemProps) => {
  const {
    children,
    active,
    className,
    as: Component = 'a',
    ...props
  } = itemProps as DropdownItemImplProps;
  const { bulmaHelperClasses, rest } = useBulmaClasses(props);
  // The anchor's attributes reach an anchor and nothing else — `<div href>` and
  // `<button target>` are invalid HTML. The same rule Menu applies, for the same
  // reason: the type now derives these from `as`, and deriving them must not
  // quietly widen where they land. The type stops a direct caller; this stops a
  // plain-JS one, a loose `{...props}` spread, and the genericity a wrapping HOC
  // erases.
  //
  // The whole link set, not `href` alone: they all arrive together under
  // `as="a"`. Menu strips `href` only, because its `as` is open and a flat set
  // would delete attributes legal on the element a caller named.
  //
  // `bestax-migrate` tracks the same question from the other side, per attribute
  // per element (`LINK_ATTR_ELEMENTS`) rather than as one set — so the two lists
  // are not interchangeable and neither derives from the other.
  //
  // Menu's condition also admits a custom component and a custom element, which
  // own their prop contracts. Here the set follows the tag: an `<a>` keeps all
  // of them, a `<button>` keeps `type`, and any other `as` keeps none of them.
  const forwarded =
    Component === 'a'
      ? rest
      : Component === 'button'
        ? omitAttrs(rest, STRIP_FROM_BUTTON)
        : omitAttrs(rest, ANCHOR_ONLY_ATTRS);
  return (
    <Component
      className={classNames(
        usePrefixedClassNames('dropdown-item', {
          'is-active': active,
        }),
        bulmaHelperClasses,
        className
      )}
      data-testid="dropdown-item"
      // The current item, as Menu.Item and Navbar.Item mark theirs, with
      // "true" rather than "page": a menu's items are actions more often than
      // pages. Before the spread, so an `aria-current` the caller passes
      // decides, `false` and `undefined` included.
      aria-current={active ? 'true' : undefined}
      {...forwarded}
      // After `forwarded` for the same reason as `role` and `type` below: a
      // spread carrying `tabIndex: undefined` would otherwise erase the
      // default. The item keeps its menu role and its place in the arrow-key
      // order, but a `<div>` or an anchor without an `href` cannot take focus
      // without a tabindex, so the arrow keys stall on it.
      tabIndex={(forwarded as { tabIndex?: number }).tabIndex ?? 0}
      // After `forwarded` for the same reason as `type` below: a spread
      // carrying `role: undefined` would otherwise erase the default, and an
      // item with no role drops out of the menu and its arrow-key order.
      role={(forwarded as { role?: React.AriaRole }).role ?? 'menuitem'}
      // A menu item inside a form must not submit it. `<button>` defaults to
      // type="submit", and a filter or sort menu sitting in a form is ordinary.
      // Dropdown's own trigger sets it, and `Avatar` and `Menu.Item` default it
      // the same way. A caller's `submit` or `reset` still wins, and anything
      // else becomes `button`, since HTML reads a value it does not define for
      // a button as submit too; `buttonType` says more.
      //
      // After `forwarded`, reading through it rather than before it: React
      // treats `type={undefined}` as "remove the attribute", and a spread
      // carrying an absent key is how that arrives. Spreading the default first
      // let such a spread erase it and restore the submit behaviour, so the
      // guard only held for callers who passed nothing.
      {...(Component === 'button'
        ? { type: buttonType((forwarded as { type?: unknown }).type) }
        : {})}
    >
      {children}
    </Component>
  );
}) as ConstrainedPolymorphicComponentWithoutRef<
  DropdownItemOwnProps,
  DropdownItemElement,
  'a'
>;

/**
 * Bulma Dropdown divider.
 *
 * @function
 * @returns {JSX.Element} The rendered divider element.
 */
export const DropdownDivider: React.FC = () => (
  <hr className={usePrefixedClassNames('dropdown-divider')} />
);

/** Bulma Dropdown component with Item and Divider sub-components. */
export const Dropdown = withSubComponents(
  DropdownComponent,
  {
    Item: DropdownItem,
    Divider: DropdownDivider,
  },
  'Dropdown'
);

export default Dropdown;
