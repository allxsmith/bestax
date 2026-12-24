/**
 * A marketing site's navbar: the brand on the left, the site's pages in the
 * middle, and its actions on the right, folding into the burger's menu on a
 * phone and tablet. Each page is a router link, marked as the current page
 * where the address matches it, or as the section a page under it is in.
 */
import { useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Link, useMatch } from 'react-router';
import { Buttons, Container, Navbar } from '@allxsmith/bestax-bulma';

export interface SiteLink {
  label: string;
  /** The router path, `/services` or `/#faq` for a section of a page. */
  to: string;
  /**
   * The pages under this one, as a route pattern such as `/episodes/*`: the
   * link stays marked while the reader is on one of them.
   */
  within?: string;
}

function PageItem({
  label,
  to,
  within,
  inverted,
}: SiteLink & { inverted?: boolean }) {
  const [path] = to.split('#');
  const current = useMatch({ path: path || '/', end: true });
  const under = useMatch(within ?? '/');
  // A link to a section of a page is never the current page. The current
  // page takes primary's text, bold, rather than Bulma's active fill. On a
  // transparent navbar over a colored hero it's bold in the hero's own item
  // color, which the hero swaps on hover and focus as it does for the rest.
  const here = Boolean(current) && !to.includes('#');
  const active = here || Boolean(within && under);
  return (
    <Navbar.Item
      as={Link}
      to={to}
      aria-current={here ? 'page' : active ? 'true' : undefined}
      textColor={active && !inverted ? 'primary' : undefined}
      colorShade={active && !inverted ? 'on-scheme' : undefined}
      textWeight={active ? (inverted ? 'bold' : 'semibold') : undefined}
    >
      {label}
    </Navbar.Item>
  );
}

export function SiteNavbar({
  brand,
  links,
  actions,
  touchActions,
  label = 'Main',
  transparent,
  contained,
  className,
}: {
  /**
   * What the brand item shows, linked to the home page. On a narrow phone it
   * gives way to the touch actions and the burger: it shrinks to the room
   * they leave, its words wrap, and a word still too wide is clipped, as is
   * anything placed to stick out of the item, at every width. So a brand with
   * a line under its name, or a long name, hides the line or steps the name
   * down on mobile to stay whole on one line.
   */
  brand: ReactNode;
  links: SiteLink[];
  /** The buttons at the right, from the desktop up, and in the burger's menu. */
  actions?: ReactNode;
  /** Icon buttons beside the burger on a phone and tablet, such as a call button. */
  touchActions?: ReactNode;
  label?: string;
  /** For a navbar laid over a hero, which shows through it. */
  transparent?: boolean;
  /**
   * Holds the brand and the menu to a Container's width, so they line up
   * with the sections under the navbar rather than the window's edges.
   */
  contained?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const burgerRef = useRef<HTMLButtonElement>(null);
  // A link followed from the burger's menu closes it, and so does a button.
  // The button is hidden with the menu, so the burger takes the keyboard: a
  // dialog the button opened hands it back there.
  const closeMenu = (event: MouseEvent) => {
    if (!open) return;
    setOpen(false);
    if ((event.target as Element).closest('button')) burgerRef.current?.focus();
  };

  const bar = (
    <>
      <Navbar.Brand>
        {/* The brand gives way on a narrow phone: Bulma's items never
            shrink, so the brand alone may, to the room the touch actions and
            the burger leave it. Its words wrap, and what still doesn't fit is
            clipped rather than pushing the burger off the screen. */}
        <Navbar.Item as={Link} to="/" flexShrink="1" overflow="hidden">
          {brand}
        </Navbar.Item>
        {touchActions && (
          // The brand's own padding spaces it from these, so they keep
          // only a little of their own, to leave the brand more room.
          <Navbar.Item as="div" ml="auto" px="1" visibilityDesktop="hidden">
            {touchActions}
          </Navbar.Item>
        )}
        <Navbar.Burger
          ref={burgerRef}
          active={open}
          aria-controls="site-navbar-menu"
          onClick={() => setOpen(value => !value)}
          ml={touchActions ? '0' : undefined}
        />
      </Navbar.Brand>
      <Navbar.Menu id="site-navbar-menu" active={open} onClick={closeMenu}>
        <Navbar.Start mx="auto">
          {links.map(link => (
            <PageItem key={link.to} {...link} inverted={transparent} />
          ))}
        </Navbar.Start>
        {actions && (
          <Navbar.End>
            <Navbar.Item as="div">
              <Buttons>{actions}</Buttons>
            </Navbar.Item>
          </Navbar.End>
        )}
      </Navbar.Menu>
    </>
  );

  return (
    <Navbar
      aria-label={label}
      hasShadow={!transparent}
      transparent={transparent}
      className={className}
    >
      {contained ? <Container>{bar}</Container> : bar}
    </Navbar>
  );
}
