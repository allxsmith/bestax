import { Link as RouterLink, useLocation, useNavigate } from 'react-router';
import { AppFrame, Dropdown, Navbar, Span } from '@allxsmith/bestax-bulma';
import { SchemeToggle } from '../blocks/color-scheme';
import { SearchButton } from '../blocks/site-search';
import { RELEASES, SITE, TOP } from '../content';
import { Brand } from './Brand';

/** The versions with docs or notes to read, and the release notes. */
export function VersionMenu() {
  const navigate = useNavigate();
  return (
    <Dropdown right label={SITE.version}>
      {RELEASES.map(release => (
        <Dropdown.Item
          key={release.id}
          as="button"
          active={release.version === SITE.version}
          onClick={() => void navigate(`/releases#${release.id}`)}
        >
          {release.version}{' '}
          <Span textSize="7" ml="2">
            {release.note}
          </Span>
        </Dropdown.Item>
      ))}
      <Dropdown.Divider />
      <Dropdown.Item as="button" onClick={() => void navigate('/releases')}>
        Release notes
      </Dropdown.Item>
    </Dropdown>
  );
}

/**
 * The bar across the top of every page. Below the desktop its links, its
 * search and its version menu are in the drawer the burger opens, and the
 * search keeps a button of its own.
 */
export function Header() {
  const { pathname } = useLocation();
  return (
    <Navbar aria-label="Site">
      <Navbar.Brand>
        <Navbar.Item
          as={RouterLink}
          to="/"
          aria-label={`${SITE.name} docs, home`}
        >
          <Brand />
        </Navbar.Item>
        <Navbar.Item as="div" ml="auto" visibilityDesktop="hidden">
          <SearchButton compact label="Search docs" />
        </Navbar.Item>
        <AppFrame.Burger ml="0" visibilityDesktop="hidden" />
      </Navbar.Brand>
      <Navbar.Menu>
        <Navbar.Start>
          {TOP.map(part => {
            // The part being read takes primary's text and an underline,
            // where Bulma's active item is filled with the link color.
            const here = pathname.startsWith(part.under);
            return (
              <Navbar.Item
                key={part.to}
                as={RouterLink}
                to={part.to}
                aria-current={here ? 'true' : undefined}
                textColor={here ? 'primary' : undefined}
                colorShade={here ? 'on-scheme' : undefined}
                textWeight={here ? 'semibold' : undefined}
              >
                {part.label}
              </Navbar.Item>
            );
          })}
        </Navbar.Start>
        <Navbar.End>
          <Navbar.Item as="div">
            <SearchButton label="Search docs" />
          </Navbar.Item>
          <Navbar.Item as="div">
            <VersionMenu />
          </Navbar.Item>
          <Navbar.Item as="div">
            <SchemeToggle />
          </Navbar.Item>
        </Navbar.End>
      </Navbar.Menu>
    </Navbar>
  );
}
