import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import {
  Badge,
  Dropdown,
  Icon,
  IconButton,
  Span,
} from '@allxsmith/bestax-bulma';
import { Sign } from './Sign';
import { SchemeSwitch, SchemeToggle } from '../blocks/color-scheme';
import { me } from '../data/people';
import { seeNotices, useStore } from '../data/store';
import { NOTICES } from '../data/work';
import { Face } from './Face';
import { COMPANY } from './hooks';
import { Mark } from './Mark';

const PLACES = [
  ['/', 'Home'],
  ['/people', 'People'],
  ['/handbook', 'Handbook'],
  ['/requests', 'Requests'],
  ['/time-off', 'Time off'],
  ['/spaces', 'Spaces'],
  ['/pay', 'Pay'],
  ['/learning', 'Learning'],
] as const;

const isIn = (pathname: string, to: string) =>
  to === '/'
    ? pathname === '/' || pathname.startsWith('/news')
    : pathname === to || pathname.startsWith(`${to}/`);

/** The bar across the top, and the phone's menu under it. */
export function TopBar() {
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  const { seen } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  // The menu is for going somewhere, so it shuts on the way.
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) {
    setLastKey(key);
    setIsOpen(false);
  }
  const menuRef = useRef<HTMLButtonElement>(null);

  // The slash key goes to the search, unless you're typing.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      const at = event.target as HTMLElement | null;
      if (
        event.key !== '/' ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        at?.closest('input, textarea, select, [contenteditable]')
      )
        return;
      event.preventDefault();
      const box = document.getElementById('search-box');
      if (box) box.focus();
      else void navigate('/search', { state: 'typing' });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  const fresh = NOTICES.filter(({ id }) => !seen.includes(id)).length;
  return (
    <header
      className="top-bar"
      onKeyDown={event => {
        if (event.key !== 'Escape' || !isOpen) return;
        setIsOpen(false);
        menuRef.current?.focus();
      }}
    >
      <div className="page-width top-row">
        <IconButton
          ref={menuRef}
          className="top-button is-narrow-only"
          icon={<Icon name={isOpen ? 'xmark' : 'bars'} />}
          aria-label="Menu"
          aria-expanded={isOpen}
          aria-controls="menu"
          onClick={() => setIsOpen(!isOpen)}
        />
        <Link to="/" className="brand">
          <Mark />
          <span className="hd">{COMPANY}</span>
        </Link>
        <nav aria-label="Main" className="top-places is-wide-only">
          {PLACES.map(([to, name]) => (
            <Link
              key={to}
              to={to}
              aria-current={pathname === to ? 'page' : undefined}
              className={isIn(pathname, to) ? 'is-here' : undefined}
            >
              {name}
            </Link>
          ))}
        </nav>
        <div className="top-tools">
          <Link to="/search" className="top-search is-wide-only">
            <Icon name="magnifying-glass" size="small" />
            <Span>Search</Span>
            <kbd aria-hidden="true">/</kbd>
          </Link>
          <IconButton
            as={Link}
            to="/search"
            className="top-button is-narrow-only"
            icon={<Icon name="magnifying-glass" />}
            aria-label="Search"
          />
          <SchemeToggle className="top-button is-tablet-up" />
          <Dropdown
            right
            className="notices"
            label={
              <>
                <Badge
                  content={fresh}
                  color="primary"
                  invisible={fresh === 0}
                  overlap="circle"
                >
                  <Icon name="bell" variant="regular" />
                </Badge>
                <Span className="is-sr-only">
                  {fresh === 0 ? 'Notices' : 'new notices'}
                </Span>
              </>
            }
            onActiveChange={isNow => {
              // They count as seen once the list shuts.
              if (!isNow) seeNotices(NOTICES.map(({ id }) => id));
            }}
          >
            {NOTICES.map(({ id, icon, text, when, to }) => (
              <Dropdown.Item
                key={id}
                as="button"
                type="button"
                className={seen.includes(id) ? undefined : 'is-new'}
                onClick={() => void navigate(to)}
              >
                <Sign name={icon} />
                <span>
                  <b>{text}</b>
                  <span>{when}</span>
                </span>
              </Dropdown.Item>
            ))}
          </Dropdown>
          <Link
            to={`/people?person=${me.id}`}
            className="top-me"
            aria-label={`CM, ${me.name}, your page`}
          >
            <Face person={me} />
          </Link>
        </div>
      </div>
      {isOpen && (
        <div className="top-menu" id="menu">
          <nav aria-label="Menu" className="page-width">
            <ul>
              {PLACES.map(([to, name]) => (
                <li key={to}>
                  <Link
                    to={to}
                    onClick={() => setIsOpen(false)}
                    className={isIn(pathname, to) ? 'is-here' : undefined}
                  >
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
            <SchemeSwitch />
          </nav>
        </div>
      )}
    </header>
  );
}
