import React, {
  forwardRef,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { classNames, usePrefixedClassNames } from '../helpers/classNames';
import { useMergedRef } from '../helpers/mergeRefs';
import { withSubComponents } from '../helpers/withSubComponents';
import type { PolymorphicComponent } from '../helpers/polymorphic';
import { buttonType } from '../helpers/buttonType';
import { getActiveElementInTree, parentInPage } from '../helpers/shadowDom';
import { useHoverDismiss } from '../helpers/useHoverDismiss';
import { chain } from '../helpers/useHoverOpen';
import { isAtBulmaBreakpoint } from '../helpers/useBulmaViewport';
import { useOutsideFocus } from '../helpers/useOutsidePress';
import {
  useBulmaClasses,
  BulmaClassesProps,
  validColors,
} from '../helpers/useBulmaClasses';

/**
 * Shared state a `Navbar.Dropdown` exposes to its `Navbar.Link` trigger so the
 * trigger needs no hand-wired ARIA or keyboard handling.
 */
interface NavbarDropdownContextValue {
  /** Whether the dropdown is currently open. */
  active: boolean;
  /** Flips the open state. */
  toggle: () => void;
  /**
   * What the link's Escape does on an open dropdown: closes it, and puts the
   * menu away if the pointer or focus would still show it. The root's own
   * Escape handles a menu only the pointer or focus shows.
   */
  close: () => void;
}

const NavbarDropdownContext =
  React.createContext<NavbarDropdownContextValue | null>(null);

/**
 * Props for the Navbar component.
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the root `<nav>` element.
 */
export interface NavbarProps
  extends
    React.HTMLAttributes<HTMLElement>,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /** Additional CSS classes for the navbar. */
  className?: string | undefined;
  /** Text color for the navbar. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Bulma color modifier for the navbar. */
  color?:
    | 'primary'
    | 'link'
    | 'info'
    | 'success'
    | 'warning'
    | 'danger'
    | 'black'
    | 'dark'
    | 'light'
    | 'white'
    | undefined;
  /** Background color for the navbar. */
  bgColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Renders the navbar with a transparent background. */
  transparent?: boolean;
  /**
   * Renders Bulma's `is-spaced`: padding around the navbar, rounded items
   * and boxed dropdowns. Bulma applies it from the desktop breakpoint up, so
   * below that the navbar looks the same either way. From desktop up a
   * spaced navbar with `fixed="top"` is taller than `has-navbar-fixed-top`
   * pads the page for. Bulma's `has-spaced-navbar-fixed-top` is meant to pad
   * it for the taller navbar, but it reads `--bulma-navbar-padding-vertical`,
   * which Bulma sets on the navbar only, so on `<html>` it sets the page's
   * padding to `0` and takes away `has-navbar-fixed-top`'s. Register that
   * variable on `:root` with the padding the navbar uses (Bulma's default is
   * `1rem`) to make it work beside `has-navbar-fixed-top`, or pad the page
   * yourself; the same goes for the `-bottom` pair with `fixed="bottom"`.
   */
  isSpaced?: boolean;
  /**
   * Renders Bulma's `has-shadow`: a shadow below the navbar, or above it with
   * `fixed="bottom"`. Off unless set, since Bulma's navbar has no shadow of
   * its own. `Box` and `Card` take a `hasShadow` that defaults to `true`
   * instead, because Bulma gives those a shadow already.
   */
  hasShadow?: boolean;
  /** Fixes the navbar to the top or bottom of the viewport. */
  fixed?: 'top' | 'bottom';
  /** Navbar content (compose with subcomponents). */
  children?: React.ReactNode;
  /**
   * Accessible name. Defaults to `main navigation`. A screen reader announces
   * it with the landmark's role, and since the name holds the role word,
   * "navigation" is heard twice. Pass a name without it (`aria-label="Site"`),
   * and a different name on each Navbar when a page has more than one. A
   * passed `aria-label` replaces the default, and `aria-label={undefined}`
   * removes it, leaving the landmark unnamed.
   * @defaultValue 'main navigation'
   */
  'aria-label'?: React.AriaAttributes['aria-label'];
}

/**
 * The `Navbar` component implements Bulma's powerful, responsive navigation bar for your Bulma React UI.
 *
 * @function
 * @param {NavbarProps} props - Props for the Navbar component.
 * @param {React.Ref<HTMLElement>} ref - Forwarded ref to the root `<nav>` element.
 * @returns {JSX.Element} The rendered navbar.
 * @see {@link https://bulma.io/documentation/components/navbar/ | Bulma Navbar documentation}
 */
const NavbarComponent = forwardRef<HTMLElement, NavbarProps>(
  function NavbarComponent(
    {
      className,
      textColor,
      bgColor,
      color,
      transparent,
      isSpaced,
      hasShadow,
      fixed,
      children,
      ...props
    },
    ref
  ) {
    const { bulmaHelperClasses, rest } = useBulmaClasses({
      color: textColor,
      backgroundColor: bgColor,
      ...props,
    });

    // Generate Bulma classes with prefix
    const bulmaClasses = usePrefixedClassNames('navbar', {
      [`is-${color}`]: color,
      'is-transparent': transparent,
      'is-spaced': isSpaced,
      'has-shadow': hasShadow,
      [`is-fixed-${fixed}`]: fixed,
    });

    const navbarClasses = classNames(
      bulmaClasses,
      bulmaHelperClasses,
      className
    );

    return (
      <nav
        ref={ref}
        className={navbarClasses}
        role="navigation"
        aria-label="main navigation"
        {...rest}
      >
        {children}
      </nav>
    );
  }
);

/**
 * Props for the NavbarBrand component.
 */
export interface NavbarBrandProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /** Additional CSS classes. */
  className?: string | undefined;
  /** Text color for the brand. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /**
   * Renders `has-text-<color>`, exactly like `textColor`. Bulma has no
   * `.navbar-brand.is-<color>` rule, so this is not a filled variant.
   * `textColor` takes precedence when both are set, and is the one that
   * reaches the full color list.
   */
  color?:
    'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  /** Brand content. */
  children?: React.ReactNode;
}

/**
 * For logo and branding (left side)
 *
 * @function
 * @param {NavbarBrandProps} props - Props for the NavbarBrand component.
 * @returns {JSX.Element} The rendered brand area.
 */
export const NavbarBrand: React.FC<NavbarBrandProps> = ({
  className,
  children,
  textColor,
  color,
  ...props
}) => {
  const { bulmaHelperClasses, rest } = useBulmaClasses({
    color: textColor ?? color,
    ...props,
  });

  return (
    <div
      className={classNames(
        usePrefixedClassNames('navbar-brand'),
        bulmaHelperClasses,
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
};

/**
 * The NavbarItem component's own props — everything it adds on top of the
 * attributes of whatever element `as` renders.
 */
export interface NavbarItemOwnProps extends Omit<
  BulmaClassesProps,
  'color' | 'backgroundColor'
> {
  /**
   * Not accepted. `color` here would be the deprecated presentational HTML
   * attribute, and `useBulmaClasses` consumes any `color` key as a Bulma helper
   * before the target could see it — so it is declared unavailable rather than
   * silently eaten. Use `textColor` / `bgColor`.
   * @internal
   */
  color?: never;
  /**
   * Not accepted under this name. `useBulmaClasses` consumes any
   * `backgroundColor` key before `rest` is spread, so a custom `as` target
   * declaring one would never receive it. Use `bgColor`.
   * @internal
   */
  backgroundColor?: never;
  /** Additional CSS classes. */
  className?: string | undefined;
  /**
   * Marks the item as the current one. It adds Bulma's `is-active` class, and
   * `aria-current="page"` on the element `as` renders, so assistive tech can
   * tell which item is current too. An `aria-current` you pass wins, even
   * `undefined`: use it to say something else (`"location"` for a section of
   * one page, say), or `aria-current={false}` to turn it off. An `active` item
   * that isn't navigation takes `aria-current={false}`: an `as="button"`
   * control, say, or a `has-dropdown` container like the
   * `<Navbar.Item as="div" className="has-dropdown" active>` older
   * bestax-migrate versions wrote. That one can be a `Navbar.Dropdown` instead.
   * Bulma fills an active link item with its selected color, the link color in
   * a navbar with no `color`. bestax's stylesheets give the text that color's
   * invert, where Bulma's own leaves it in the navbar's text color, dark gray
   * on blue on the light scheme. With a `bgColor` the text keeps the navbar's
   * color, and a fill of your own from CSS wants a `textColor` too.
   */
  active?: boolean;
  /** Text color for the item. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Background color for the item. */
  bgColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Navbar item content. */
  children?: React.ReactNode;
}

/**
 * Props for the NavbarItem component. The DOM attributes and the `ref` both
 * follow `as`: rendering as a router link accepts that component's props (`to`
 * and friends) by inference, and `as="span"` rejects `href`.
 *
 * @extraProp {PolymorphicRef<React.ElementType>} [ref] - Ref forwarded to the element `as` renders, typed from `as`: the DOM node for an intrinsic tag, or whatever handle a custom component exposes.
 */
export type NavbarItemProps<T extends React.ElementType = 'a'> =
  NavbarItemOwnProps &
    Omit<React.ComponentPropsWithoutRef<T>, keyof NavbarItemOwnProps | 'as'> & {
      /**
       * Render as another intrinsic element (`'span'`, `'div'`, `'button'`) or a custom component (e.g. a router link). Defaults to `'a'`.
       *
       * `'button'` renders `type="button"`, so an item inside a form does not submit it. Pass
       * `type="submit"` or `type="reset"` and yours is used; any other value, or a spread
       * carrying `type: undefined`, renders `type="button"`.
       */
      as?: T | undefined;
    };

/**
 * The shape the implementation destructures. The public contract is the generic
 * `NavbarItemProps<T>` above — the body cannot see through `T`.
 */
type NavbarItemImplProps = NavbarItemOwnProps & {
  as?: React.ElementType;
  type?: React.ButtonHTMLAttributes<HTMLButtonElement>['type'];
};

/**
 * Navigation links, buttons, or custom content
 *
 * @function
 * @param {NavbarItemProps} props - Props for the NavbarItem component.
 * @param {React.Ref} ref - Forwarded ref to the element `as` renders.
 * @returns {JSX.Element} The rendered item.
 */
export const NavbarItem = forwardRef(function NavbarItem(
  itemProps: NavbarItemProps,
  ref: React.Ref<HTMLElement>
) {
  const {
    className,
    as: Component = 'a',
    active,
    textColor,
    bgColor,
    children,
    ...props
  } = itemProps as NavbarItemImplProps;
  const { bulmaHelperClasses, rest } = useBulmaClasses({
    color: textColor,
    backgroundColor: bgColor,
    ...props,
  });

  return (
    <Component
      ref={ref}
      className={classNames(
        usePrefixedClassNames('navbar-item', {
          'is-active': active,
        }),
        bulmaHelperClasses,
        className
      )}
      // The active item is the current page, the way Menu.Item and Pagination
      // mark theirs. Before the spread, so an `aria-current` the caller passes
      // decides, `false` and `undefined` included. bestax-migrate converts
      // `is-active` to `active` only beside an `aria-current` of the
      // element's own, and relies on that to render the same markup.
      aria-current={active ? 'page' : undefined}
      {...rest}
      // A `<button>` defaults to type="submit", and a navbar inside a form must
      // not submit it. After the spread, reading through it, so a spread
      // carrying `type: undefined` cannot erase the default. A caller's
      // `submit` or `reset` still wins; `buttonType` says more.
      {...(Component === 'button' ? { type: buttonType(rest.type) } : {})}
    >
      {children}
    </Component>
  );
}) as PolymorphicComponent<NavbarItemOwnProps, 'a'>;

NavbarItem.displayName = 'NavbarItem';

/**
 * Props for the NavbarBurger component.
 * @extraProp {React.Ref<HTMLButtonElement>} [ref] - Ref forwarded to the burger button element.
 * @extraProp {'button' | 'submit' | 'reset'} [type='button'] - Button type. Defaults to `'button'`, so a burger inside a form does not submit it. Pass `'submit'` or `'reset'` and yours is used; any other value, or a spread carrying `type: undefined`, renders `'button'`.
 */
export interface NavbarBurgerProps
  extends
    Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'aria-expanded'>,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /** Additional CSS classes. */
  className?: string | undefined;
  /** Text color for the burger. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /**
   * Renders `has-text-<color>`, exactly like `textColor`. Bulma has no
   * `.navbar-burger.is-<color>` rule, so this is not a filled variant.
   * `textColor` takes precedence when both are set, and is the one that
   * reaches the full color list.
   */
  color?:
    'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  /** Whether the burger is active. */
  active?: boolean;
  /**
   * Custom content inside the burger, rendered after its four bar spans.
   * Bulma styles every `<span>` in the burger as a bar, so an extra span here
   * draws an extra bar.
   */
  children?: React.ReactNode;
  /**
   * Accessible name. Pass your own to replace it. An empty one, or a spread
   * carrying `'aria-label': undefined`, keeps the default rather than leaving
   * the button unnamed.
   * @defaultValue 'menu'
   */
  'aria-label'?: React.AriaAttributes['aria-label'];
  /**
   * Expanded state for assistive technology. It follows `active` unless you
   * pass `true` or `false`, and `null` leaves it off, for a burger whose
   * state isn't known yet; a spread carrying `'aria-expanded': undefined`
   * still follows `active`.
   * @defaultValue active
   */
  'aria-expanded'?: boolean | null | undefined;
  /** Click handler. */
  onClick?: React.MouseEventHandler<HTMLButtonElement> | undefined;
}

/**
 * Responsive menu toggle (mobile)
 *
 * @function
 * @param {NavbarBurgerProps} props - Props for the NavbarBurger component.
 * @param {React.Ref<HTMLButtonElement>} ref - Forwarded ref to the burger button element.
 * @returns {JSX.Element} The rendered burger.
 */
export const NavbarBurger = forwardRef<HTMLButtonElement, NavbarBurgerProps>(
  function NavbarBurger(
    { className, active, textColor, color, children, ...props },
    ref
  ) {
    const { bulmaHelperClasses, rest } = useBulmaClasses({
      color: textColor ?? color,
      ...props,
    });

    return (
      <button
        ref={ref}
        className={classNames(
          usePrefixedClassNames('navbar-burger', {
            'is-active': active,
          }),
          bulmaHelperClasses,
          className
        )}
        {...rest}
        // After the spread, reading through it: a key the spread carries with
        // no value would otherwise erase the default, leaving a nameless
        // button that submits the form around it. An empty label falls back
        // too: the button is drawn as an icon, so `''` would leave it unnamed.
        // A caller's own value still wins; `buttonType` says more.
        aria-label={rest['aria-label'] || 'menu'}
        aria-expanded={
          rest['aria-expanded'] === null
            ? undefined
            : (rest['aria-expanded'] ?? !!active)
        }
        type={buttonType(rest.type)}
      >
        {/* Bulma v1's burger mixin positions four spans: the first two meet
            in the middle (they rotate into the X), the third and fourth draw
            the top and bottom bars. */}
        <span aria-hidden="true"></span>
        <span aria-hidden="true"></span>
        <span aria-hidden="true"></span>
        <span aria-hidden="true"></span>
        {children}
      </button>
    );
  }
);

NavbarBurger.displayName = 'NavbarBurger';

/**
 * Props for the NavbarMenu component.
 */
export interface NavbarMenuProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /** Additional CSS classes. */
  className?: string | undefined;
  /** Text color for the menu. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /**
   * Renders `has-text-<color>`, exactly like `textColor`. Bulma has no
   * `.navbar-menu.is-<color>` rule, so this is not a filled variant.
   * `textColor` takes precedence when both are set, and is the one that
   * reaches the full color list.
   */
  color?:
    'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  /** Whether the menu is active. */
  active?: boolean;
  /** Menu content. */
  children?: React.ReactNode;
}

/**
 * Collapsible content (contains `Navbar.Start` and `Navbar.End`)
 *
 * @function
 * @param {NavbarMenuProps} props - Props for the NavbarMenu component.
 * @returns {JSX.Element} The rendered menu.
 */
export const NavbarMenu: React.FC<NavbarMenuProps> = ({
  className,
  active,
  textColor,
  color,
  children,
  ...props
}) => {
  const { bulmaHelperClasses, rest } = useBulmaClasses({
    color: textColor ?? color,
    ...props,
  });

  return (
    <div
      className={classNames(
        usePrefixedClassNames('navbar-menu', {
          'is-active': active,
        }),
        bulmaHelperClasses,
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
};

/**
 * Props for the NavbarStartEnd component.
 */
export interface NavbarStartEndProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /** Additional CSS classes. */
  className?: string | undefined;
  /** Text color. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /**
   * Renders `has-text-<color>`, exactly like `textColor`. Bulma has no
   * `is-<color>` rule for this area, so this is not a filled variant.
   * `textColor` takes precedence when both are set, and is the one that
   * reaches the full color list.
   */
  color?:
    'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  /** Content. */
  children?: React.ReactNode;
}

/**
 * Left-aligned menu area
 *
 * @function
 * @param {NavbarStartEndProps} props - Props for the NavbarStart component.
 * @returns {JSX.Element} The rendered start area.
 */
export const NavbarStart: React.FC<NavbarStartEndProps> = ({
  className,
  textColor,
  color,
  children,
  ...props
}) => {
  const { bulmaHelperClasses, rest } = useBulmaClasses({
    color: textColor ?? color,
    ...props,
  });
  return (
    <div
      className={classNames(
        usePrefixedClassNames('navbar-start'),
        bulmaHelperClasses,
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
};

/**
 * Right-aligned menu area
 *
 * @function
 * @param {NavbarStartEndProps} props - Props for the NavbarEnd component.
 * @returns {JSX.Element} The rendered end area.
 */
export const NavbarEnd: React.FC<NavbarStartEndProps> = ({
  className,
  textColor,
  color,
  children,
  ...props
}) => {
  const { bulmaHelperClasses, rest } = useBulmaClasses({
    color: textColor ?? color,
    ...props,
  });
  return (
    <div
      className={classNames(
        usePrefixedClassNames('navbar-end'),
        bulmaHelperClasses,
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
};

/**
 * The NavbarLink component's own props — everything it adds on top of the
 * attributes of whatever element `as` renders.
 */
export interface NavbarLinkOwnProps extends Omit<
  BulmaClassesProps,
  'color' | 'backgroundColor'
> {
  /**
   * Not accepted. `color` here would be the deprecated presentational HTML
   * attribute, and `useBulmaClasses` consumes any `color` key as a Bulma helper
   * before the target could see it — so it is declared unavailable rather than
   * silently eaten. Use `textColor` / `bgColor`.
   * @internal
   */
  color?: never;
  /**
   * Not accepted under this name. `useBulmaClasses` consumes any
   * `backgroundColor` key before `rest` is spread, so a custom `as` target
   * declaring one would never receive it. Use `bgColor`.
   * @internal
   */
  backgroundColor?: never;
  /** Additional CSS classes. */
  className?: string | undefined;
  /** Remove the dropdown arrow indicator. */
  arrowless?: boolean;
  /** Text color. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Background color. */
  bgColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Link content. */
  children?: React.ReactNode;
}

/**
 * Props for the NavbarLink component. The DOM attributes and the `ref` both
 * follow `as`: `as="button"` accepts the button attributes and a button ref,
 * and `as="span"` rejects `href` and `target`. Not `rel` — React declares it on
 * `HTMLAttributes<T>`, so it is valid on every element, and rejecting it would
 * mean diverging from React's own typing.
 *
 * @extraProp {PolymorphicRef<React.ElementType>} [ref] - Ref forwarded to the element `as` renders, typed from `as`: the DOM node for an intrinsic tag, or whatever handle a custom component exposes.
 */
export type NavbarLinkProps<T extends React.ElementType = 'a'> =
  NavbarLinkOwnProps &
    Omit<React.ComponentPropsWithoutRef<T>, keyof NavbarLinkOwnProps | 'as'> & {
      /**
       * Render as another intrinsic element (`'button'`, `'span'`) or a custom component. Defaults to `'a'`.
       *
       * Inside a `Navbar.Dropdown` this also decides the trigger's semantics. A custom
       * component is taken to be interactive already — a router link, typically — so it
       * keeps its own role and click behaviour. An intrinsic tag is judged on what it is:
       * `'button'`, or anything carrying an `href`, is left alone, and everything else
       * (`'span'`, a bare `'a'`, a custom element) gets `role="button"`, `tabIndex` and a
       * click that opens the dropdown.
       *
       * If your custom component renders something non-interactive, pass `role="button"` and
       * it takes that fallback too — `tabIndex` and click included. The keyboard path is
       * attached either way.
       *
       * `'button'` renders `type="button"`, so a link inside a form does not submit it. Pass
       * `type="submit"` or `type="reset"` and yours is used; any other value, or a spread
       * carrying `type: undefined`, renders `type="button"`.
       */
      as?: T | undefined;
    };

/**
 * The shape the implementation destructures. The public contract is the generic
 * `NavbarLinkProps<T>` above — the body cannot see through `T`, so it names the
 * handful of DOM props it actually reads back off `rest`.
 */
type NavbarLinkImplProps = NavbarLinkOwnProps & {
  as?: React.ElementType;
  href?: string;
  role?: React.AriaRole;
  onKeyDown?: React.KeyboardEventHandler<HTMLAnchorElement>;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
  type?: React.ButtonHTMLAttributes<HTMLButtonElement>['type'];
};

/**
 * Dropdown trigger with arrow indicator (use as first child of `Navbar.Dropdown`)
 *
 * @function
 * @param {NavbarLinkProps} props - Props for the NavbarLink component.
 * @param {React.Ref} ref - Forwarded ref to the element `as` renders.
 * @returns {JSX.Element} The rendered navbar link.
 */
export const NavbarLink = forwardRef(function NavbarLink(
  linkProps: NavbarLinkProps,
  ref: React.Ref<HTMLElement>
) {
  const {
    className,
    as: Component = 'a',
    arrowless,
    textColor,
    bgColor,
    children,
    ...props
  } = linkProps as NavbarLinkImplProps;
  const { bulmaHelperClasses, rest } = useBulmaClasses({
    color: textColor,
    backgroundColor: bgColor,
    ...props,
  });

  const dropdownContext = useContext(NavbarDropdownContext);
  const hasHref = rest.href !== undefined;

  // What a custom component renders cannot be read off its input props, and the
  // prop that ends in an anchor belongs to the router, not to us — `to`, `state`,
  // `params` and a dozen further spellings all get there. Sniffing for more names
  // trades one wrong guess for another, so a non-string `as` counts as
  // interactive: announcing a real anchor as a button, and layering a synthetic
  // click over its navigation, is the worse of the two failures (#668).
  //
  // A custom ELEMENT stays out of it. A hyphenated tag is a real DOM element and
  // none of those is natively interactive, so `<x-trigger>` keeps the fallback
  // exactly like `as="span"` — the same line `Avatar` draws for `role="img"`.
  //
  // Where we are guessing, the caller settles it: a custom target that declares
  // `role="button"` is saying it is a button and not a link, so it takes the
  // whole fallback — including the click, which is the half it could not supply
  // itself. `Avatar` gives the same escape hatch to the same guess. An `href`
  // still wins: a target with somewhere to navigate is a link whatever role it
  // claims.
  const customTargetIsButton =
    typeof Component !== 'string' && rest.role === 'button';

  const isNativeInteractive =
    Component === 'button' ||
    (typeof Component !== 'string' && !customTargetIsButton) ||
    hasHref;

  // Guarded like Button's disabled blocker: these run on whatever `as` renders,
  // and a custom target's callback need not take a DOM event. One declaring
  // `onKeyDown: (k: {key: string}) => void` reaches `e.preventDefault()` and
  // throws. Composing the caller's handler is unconditional; acting on the
  // event is not ours to do when the payload is foreign.
  const isDomEvent = (e: unknown): e is { preventDefault: () => void } =>
    typeof (e as { preventDefault?: unknown })?.preventDefault === 'function';

  const handleKeyDown = (e: React.KeyboardEvent<HTMLAnchorElement>) => {
    rest.onKeyDown?.(e);
    if (!isDomEvent(e)) return;
    if (!dropdownContext || e.defaultPrevented) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      dropdownContext.toggle();
    } else if (e.key === 'Escape' && dropdownContext.active) {
      e.preventDefault();
      dropdownContext.close();
    }
  };

  // When the link is not natively interactive (no `href`, not a `<button>`) it
  // renders as `role="button"`, so a mouse/touch click has no default action to
  // open the dropdown. Compose the caller's handler and toggle the dropdown
  // unless the caller prevented the default. Native links/buttons keep their own
  // click semantics (navigation / the caller's handler).
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    rest.onClick?.(e);
    if (!isDomEvent(e)) return;
    if (!dropdownContext || isNativeInteractive || e.defaultPrevented) return;
    dropdownContext.toggle();
  };

  return (
    <Component
      ref={ref}
      className={classNames(
        usePrefixedClassNames('navbar-link', {
          'is-arrowless': arrowless,
        }),
        bulmaHelperClasses,
        className
      )}
      {...rest}
      {...(dropdownContext && {
        'aria-haspopup': 'true',
        'aria-expanded': dropdownContext.active,
        onKeyDown: handleKeyDown,
        ...(!isNativeInteractive && {
          role: 'button',
          tabIndex: 0,
          onClick: handleClick,
        }),
      })}
      // The same button type default as `Navbar.Item`, for the same reason.
      {...(Component === 'button' ? { type: buttonType(rest.type) } : {})}
    >
      {children}
    </Component>
  );
}) as PolymorphicComponent<NavbarLinkOwnProps, 'a'>;

NavbarLink.displayName = 'NavbarLink';

/**
 * Whether a focus event lands in a dialog marked `aria-modal` that `root`
 * isn't in, read through shadow roots: the event's composed path for the
 * dialog, and the page's parents for whether it holds `root`. Nodes are read
 * by their methods, not `instanceof`, so a tree in an iframe is read too.
 */
function inModalOutside(e: Event, root: Element) {
  const modal = e
    .composedPath()
    .find(
      (node): node is Element =>
        (node as Element).getAttribute?.('aria-modal') === 'true'
    );
  if (!modal) return false;
  for (let el: Element | undefined = root; el; el = parentInPage(el)) {
    if (el === modal) return false;
  }
  return true;
}

/** Whether an element on an event's path is a dialog, by role or by tag. */
const isDialog = (node: EventTarget) => {
  const el = node as Element;
  const role = el.getAttribute?.('role');
  return (
    role === 'dialog' || role === 'alertdialog' || el.localName === 'dialog'
  );
};

/**
 * A dropdown's own `Navbar.Link`: the first one in it that isn't inside a menu
 * in it. Class names are matched as names, not as a selector, so a class
 * prefix with any characters works.
 */
function ownLink(
  root: HTMLElement,
  linkClass: string,
  menuClass: string
): HTMLElement | undefined {
  return Array.from(root.getElementsByClassName(linkClass)).find(link => {
    // Each one is inside `root`, so its parents lead up to it.
    let el = link.parentElement as Element;
    while (el !== root) {
      if (el.classList.contains(menuClass)) return false;
      el = el.parentElement as Element;
    }
    return true;
  }) as HTMLElement | undefined;
}

/**
 * Props for the NavbarDropdown component.
 * @extraProp {React.Ref<HTMLDivElement>} [ref] - Ref forwarded to the dropdown container element.
 */
export interface NavbarDropdownProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Additional CSS classes. */
  className?: string | undefined;
  /** Dropdown aligned right. */
  right?: boolean;
  /** Dropdown opens upwards. */
  up?: boolean;
  /**
   * Dropdown opens on hover, and while focus is in it, as Bulma's navbar
   * shows it on a desktop-wide window. Escape puts away a menu the pointer or
   * focus is showing there, and it stays away until the pointer has left the
   * dropdown and focus has too, or until the pointer comes back or focus moves
   * onto something in it. Escape from inside the dropdown puts focus on its
   * `Navbar.Link` first, and leaves the menu as it is in the cases `active`
   * lists, such as when focus can't go back to the link.
   */
  hoverable?: boolean;
  /**
   * Dropdown is open, whether you control it or not. Escape on its
   * `Navbar.Link`, or anywhere else in the open dropdown, closes it and puts
   * focus on the link, unless a control there marks the key used, the key
   * comes from a dialog or from content opened from the menu into a portal,
   * or focus can't go back to the link. Focus landing outside the dropdown,
   * as Tab past its last item does, closes it too, and one you control is
   * told through `onActiveChange` and keeps its prop. Focus moving into
   * content opened from the menu into a portal or into a dialog marked
   * `aria-modal` it isn't in, focus going nowhere, as a window losing focus
   * does, and a press outside that doesn't move focus leave it open.
   */
  active?: boolean;
  /** Callback when dropdown active state changes. */
  onActiveChange?: (active: boolean) => void;
  /** Dropdown content. */
  children?: React.ReactNode;
}

/**
 * Dropdown parent (with options for hover, up, right, active)
 *
 * @function
 * @param {NavbarDropdownProps} props - Props for the NavbarDropdown component.
 * @param {React.Ref<HTMLDivElement>} ref - Forwarded ref to the dropdown container element.
 * @returns {JSX.Element} The rendered dropdown.
 */
export const NavbarDropdown = forwardRef<HTMLDivElement, NavbarDropdownProps>(
  function NavbarDropdown(
    {
      className,
      right,
      up,
      hoverable,
      active: activeProp,
      onActiveChange,
      onKeyDown,
      onPointerLeave,
      onPointerEnter,
      onPointerOver,
      onFocus,
      onBlur,
      onFocusCapture,
      children,
      ...props
    },
    ref
  ) {
    const [active, setActive] = useState<boolean>(!!activeProp);
    const rootRef = useRef<HTMLDivElement>(null);
    const setRoot = useMergedRef(rootRef, ref);
    // Bulma shows a `hoverable` dropdown's menu while the pointer is on it or
    // focus is in it, on a desktop-wide window; narrower, the menu is always
    // shown under the burger. Escape puts a menu shown that way away (WCAG
    // 1.4.13, content on hover is dismissible).
    const hover = useHoverDismiss(rootRef, {
      enabled: !!hoverable,
      withFocus: true,
      applies: () =>
        isAtBulmaBreakpoint(
          'desktop',
          (rootRef.current as HTMLElement).ownerDocument.defaultView
        ),
    });
    const linkClass = usePrefixedClassNames('navbar-link');
    const menuClass = usePrefixedClassNames('navbar-dropdown');

    useEffect(() => {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing to controlled prop
      if (typeof activeProp === 'boolean') setActive(activeProp);
    }, [activeProp]);

    // Keep `onActiveChange` out of the state updater (a pure function) so Strict
    // Mode's double-invoked updaters don't double-fire it — mirrors `Dropdown`.
    const toggle = () => {
      const next = !active;
      setActive(next);
      onActiveChange?.(next);
    };

    const close = () => {
      if (!active) return;
      setActive(false);
      onActiveChange?.(false);
    };

    // Escape in an open dropdown, or one the pointer or focus shows, puts
    // focus back on its Navbar.Link and closes it or puts it away, as Escape
    // on the link itself does. The link's own handler uses the
    // key first, and so may a control in the dropdown that marks it used. An
    // IME's Escape only cancels its composition, and one from a dialog opened
    // from the menu, portaled out of the dropdown or inside it, is the
    // dialog's. When focus can't go back to the link, the menu stays open and
    // the key passes on, so focus isn't left on a hidden item.
    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(e);
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const hoverShown = hover.shown();
      if (!active && !hoverShown) return;
      if (e.nativeEvent.isComposing || e.keyCode === 229) return;
      const root = e.currentTarget;
      const path = e.nativeEvent.composedPath();
      const at = path.indexOf(root);
      if (at < 0) return;
      // A menu marked as a dialog itself is still the dropdown's menu.
      const dialogAt = path.findIndex(
        node =>
          isDialog(node) && !(node as Element).classList.contains(menuClass)
      );
      if (dialogAt >= 0 && dialogAt < at) return;
      const trigger = ownLink(root, linkClass, menuClass);
      if (!trigger) return;
      trigger.focus();
      if (getActiveElementInTree(trigger) !== trigger) return;
      e.preventDefault();
      closeOnEscape();
    };

    // The link's own Escape, which closes an open dropdown before the key
    // reaches the root, puts away a menu hover or focus shows too.
    const closeOnEscape = () => {
      if (hover.shown()) hover.dismiss();
      close();
    };

    // Focus landing outside an open dropdown, as Tab past its last item or
    // Shift+Tab past its link does, closes it, so its menu isn't left over
    // the page where the next thing focused can sit under it (WCAG 2.4.11).
    // Content opened from the menu into a portal is inside, and focus going
    // nowhere, as a window losing focus does, changes nothing. Neither does
    // focus moving into a dialog marked aria-modal that the dropdown isn't in,
    // such as a Modal an item opens, which gives focus back to the item when
    // it closes, so the item has to still be showing. A controlled dropdown is told once and keeps its prop.
    // Either is told again once it opens again or focus comes back in.
    const toldRef = useRef(false);
    useEffect(() => {
      if (active) toldRef.current = false;
    }, [active]);
    const markInsideFocus = useOutsideFocus(rootRef, active, e => {
      if (inModalOutside(e, rootRef.current as Element)) return;
      if (toldRef.current) return;
      toldRef.current = true;
      if (typeof activeProp !== 'boolean') setActive(false);
      onActiveChange?.(false);
    });
    const handleFocusCapture = (e: React.FocusEvent<HTMLDivElement>) => {
      onFocusCapture?.(e);
      markInsideFocus(e);
      toldRef.current = false;
    };

    return (
      <NavbarDropdownContext.Provider
        value={{ active, toggle, close: closeOnEscape }}
      >
        <div
          ref={setRoot}
          className={classNames(
            usePrefixedClassNames('navbar-item', 'has-dropdown', {
              'has-dropdown-up': up,
              'is-right': right,
              'is-hoverable': hoverable && !hover.dismissed,
              'is-active': active,
            }),
            className
          )}
          {...props}
          onKeyDown={handleKeyDown}
          onPointerLeave={chain(onPointerLeave, hover.onPointerLeave)}
          onPointerEnter={chain(onPointerEnter, hover.onPointerEnter)}
          onPointerOver={chain(onPointerOver, hover.onPointerOver)}
          onFocus={chain(onFocus, hover.onFocus)}
          onBlur={chain(onBlur, hover.onBlur)}
          onFocusCapture={handleFocusCapture}
        >
          {children}
        </div>
      </NavbarDropdownContext.Provider>
    );
  }
);

NavbarDropdown.displayName = 'NavbarDropdown';

/**
 * Props for the NavbarDropdownMenu component.
 */
export interface NavbarDropdownMenuProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Additional CSS classes. */
  className?: string | undefined;
  /** Dropdown aligned right. */
  right?: boolean;
  /** Dropdown opens upwards. */
  up?: boolean;
  /** Dropdown menu content. */
  children?: React.ReactNode;
}

/**
 * Dropdown menu container
 *
 * @function
 * @param {NavbarDropdownMenuProps} props - Props for the NavbarDropdownMenu component.
 * @returns {JSX.Element} The rendered dropdown menu.
 */
export const NavbarDropdownMenu: React.FC<NavbarDropdownMenuProps> = ({
  className,
  right,
  up,
  children,
  ...props
}) => (
  <div
    className={classNames(
      usePrefixedClassNames('navbar-dropdown', {
        'is-right': right,
        'is-up': up,
      }),
      className
    )}
    {...props}
  >
    {children}
  </div>
);

/**
 * Divider in dropdown menus.
 *
 * @function
 * @param {React.HTMLAttributes<HTMLHRElement>} props - Standard hr props.
 * @returns {JSX.Element} The rendered divider.
 */
export const NavbarDivider: React.FC<React.HTMLAttributes<HTMLHRElement>> = ({
  className,
  ...props
}) => (
  <hr
    className={classNames(usePrefixedClassNames('navbar-divider'), className)}
    {...props}
  />
);

// Attach subcomponents
export const Navbar = withSubComponents(
  NavbarComponent,
  {
    Brand: NavbarBrand,
    Item: NavbarItem,
    Link: NavbarLink,
    Burger: NavbarBurger,
    Menu: NavbarMenu,
    Start: NavbarStart,
    End: NavbarEnd,
    Dropdown: NavbarDropdown,
    DropdownMenu: NavbarDropdownMenu,
    Divider: NavbarDivider,
  },
  'Navbar'
);

export default Navbar;
