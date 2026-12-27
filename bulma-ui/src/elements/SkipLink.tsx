import React, { forwardRef } from 'react';
import { classNames, usePrefixedClassNames } from '../helpers/classNames';
import { Link, type LinkOwnProps } from './Link';

/**
 * Props for the SkipLink component: what `Link` takes, on the same `<a>`,
 * less `as` and `isActive`.
 *
 * @extraProp {React.Ref<HTMLAnchorElement>} [ref] - Ref forwarded to the `<a>`.
 */
export interface SkipLinkProps
  extends
    Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkOwnProps>,
    Omit<LinkOwnProps, 'isActive'> {
  /**
   * Where the link goes: `#` and the id of the page's main content. That
   * element needs the id, and `tabIndex={-1}` to take the focus, since a
   * `<main>` can't on its own. Without the `tabIndex`, the page scrolls and the
   * next Tab goes on from there, but nothing has focus. The browser looks for
   * the id when the link is pressed, so content rendered later works once it's
   * on the page, and with no such id the focus stays on the link.
   *
   * A router that keeps its routes in the hash reads `#main-content` as a
   * route. There, call `preventDefault()` in `onClick` and focus the content
   * yourself.
   */
  href?: string | undefined;
  /** The link's text. Pass your own for a page in another language. */
  children?: React.ReactNode;
}

/**
 * The `SkipLink` component renders a link to the page's main content that shows only while it has focus, so a keyboard user can pass the navigation.
 *
 * Render it first on the page, so it's the first thing Tab reaches, and give
 * the main content the id it points at and `tabIndex={-1}`. The browser does
 * the rest: it scrolls to the content and moves the focus there, so the next
 * Tab goes on from it. `AppFrame` has a skip link of its own, so a page in
 * one doesn't need this.
 *
 * @function
 * @param {SkipLinkProps} props - Props for the SkipLink component.
 * @param {React.Ref<HTMLAnchorElement>} ref - Forwarded ref to the `<a>`.
 * @returns {JSX.Element} The rendered link.
 *
 * @example
 * <SkipLink />
 * <main id="main-content" tabIndex={-1}>…</main>
 */
export const SkipLink = forwardRef<HTMLAnchorElement, SkipLinkProps>(
  function SkipLink(
    {
      href = '#main-content',
      children = 'Skip to main content',
      className,
      ...props
    },
    ref
  ) {
    const skipLinkClass = usePrefixedClassNames('skip-link-anchor');

    return (
      <Link
        {...props}
        ref={ref}
        href={href}
        className={classNames(skipLinkClass, className)}
      >
        {children}
      </Link>
    );
  }
);

SkipLink.displayName = 'SkipLink';

export default SkipLink;
