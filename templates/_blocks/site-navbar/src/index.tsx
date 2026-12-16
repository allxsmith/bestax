/**
 * A marketing site's navbar: the brand on the left, the site's pages in the
 * middle, and its actions on the right, folding into the burger's menu on a
 * phone and tablet. Each page is a router link, marked as the current page
 * where the address matches it.
 */
import { useState, type ReactNode } from 'react';
import { Link, useMatch } from 'react-router';
import { Buttons, Container, Navbar } from '@allxsmith/bestax-bulma';

export interface SiteLink {
  label: string;
  /** The router path, `/services` or `/#faq` for a section of a page. */
  to: string;
}

function PageItem({ label, to, inverted }: SiteLink & { inverted?: boolean }) {
  const [path] = to.split('#');
  const current = useMatch({ path: path || '/', end: true });
  // A link to a section of a page is never the current page. The current
  // page takes primary's text, bold, rather than Bulma's active fill. On a
  // transparent navbar over a colored hero it's bold in the hero's own item
  // color, which the hero swaps on hover and focus as it does for the rest.
  const active = Boolean(current) && !to.includes('#');
  return (
    <Navbar.Item
      as={Link}
      to={to}
      aria-current={active ? 'page' : undefined}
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
  /** What the brand item shows, linked to the home page. */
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

  const bar = (
    <>
      <Navbar.Brand>
        <Navbar.Item as={Link} to="/">
          {brand}
        </Navbar.Item>
        {touchActions && (
          <Navbar.Item as="div" ml="auto" visibilityDesktop="hidden">
            {touchActions}
          </Navbar.Item>
        )}
        <Navbar.Burger
          active={open}
          aria-controls="site-navbar-menu"
          onClick={() => setOpen(value => !value)}
          ml={touchActions ? '0' : undefined}
        />
      </Navbar.Brand>
      {/* A link followed from the burger's menu closes it. */}
      <Navbar.Menu
        id="site-navbar-menu"
        active={open}
        onClick={() => setOpen(false)}
      >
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
