import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import {
  Button,
  Icon,
  IconButton,
  Paragraph,
  Span,
} from '@allxsmith/bestax-bulma';
import { SchemeSwitch, SchemeToggle } from '../blocks/color-scheme';
import {
  OPINION,
  PAPER,
  SECTIONS,
  TODAY_WORDS,
  sectionPath,
} from '../data/paper';
import { CHARTS_PATH, storyOf } from '../data/stories';
import { Mark } from './Mark';

const PLACES = [...SECTIONS, OPINION];

/** The section the page on show belongs to, if it has one. */
function useSection() {
  const { pathname } = useLocation();
  const [, first, second] = pathname.split('/');
  if (first === 'sections') return second;
  if (first === 'opinion') return OPINION.id;
  if (first === 'live' || pathname === CHARTS_PATH) return 'harbor';
  if (first === 'stories') return storyOf(second)?.section;
  return undefined;
}

/** The paper's name on its band, and the sections under it. */
export function Masthead() {
  const { pathname, key } = useLocation();
  const section = useSection();
  const [isOpen, setIsOpen] = useState(false);
  // The menu is for going somewhere, so it shuts on the way.
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) {
    setLastKey(key);
    setIsOpen(false);
  }
  const menuRef = useRef<HTMLButtonElement>(null);

  const mine = [
    { to: '/saved#alerts', text: 'Alerts', icon: 'bell' },
    { to: '/saved', text: 'Saved', icon: 'bookmark' },
  ];

  return (
    <header
      className="masthead"
      onKeyDown={event => {
        if (event.key !== 'Escape' || !isOpen) return;
        setIsOpen(false);
        menuRef.current?.focus();
      }}
    >
      <div className="band">
        <div className="page-width band-row">
          <IconButton
            ref={menuRef}
            className="band-button is-phone"
            icon={<Icon name={isOpen ? 'xmark' : 'bars'} />}
            aria-label="Menu"
            aria-expanded={isOpen}
            aria-controls="menu"
            onClick={() => setIsOpen(!isOpen)}
          />
          <Link to="/" className="brand">
            <Mark className="brand-mark" />
            <span className="word">{PAPER}</span>
          </Link>
          <div className="band-day">
            <Paragraph className="is-strong">{TODAY_WORDS}</Paragraph>
            <Paragraph>61° and clear. High tide 6:52 pm</Paragraph>
          </div>
          <div className="band-tools">
            <IconButton
              as={Link}
              to="/search"
              className="band-button"
              icon={<Icon name="magnifying-glass" />}
              aria-label="Search"
            />
            <SchemeToggle className="band-button is-wide-only" />
            <Button
              as={Link}
              to="/subscribe"
              className="band-subscribe is-wide-only"
            >
              Subscribe
            </Button>
          </div>
        </div>
      </div>
      <div className="section-bar">
        <div className="page-width section-row">
          <nav aria-label="Sections" className="section-list">
            {PLACES.map(each => (
              <Link
                key={each.id}
                to={sectionPath(each.id)}
                aria-current={
                  pathname === sectionPath(each.id) ? 'page' : undefined
                }
                className={each.id === section ? 'is-here' : undefined}
              >
                {each.name}
              </Link>
            ))}
          </nav>
          <nav aria-label="Yours" className="section-list is-wide-only">
            {mine.map(({ to, text, icon }) => (
              <Link key={to} to={to}>
                <Icon name={icon} variant="regular" size="small" />
                <Span>{text}</Span>
              </Link>
            ))}
          </nav>
        </div>
      </div>
      {isOpen && (
        <div className="phone-menu" id="menu">
          <nav aria-label="Menu" className="page-width">
            <ul className="phone-menu-list">
              {PLACES.map(each => (
                <li key={each.id}>
                  <Link to={sectionPath(each.id)}>{each.name}</Link>
                </li>
              ))}
              {mine.map(({ to, text }) => (
                <li key={to}>
                  <Link to={to} onClick={() => setIsOpen(false)}>
                    {text}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="phone-menu-foot">
              <Button as={Link} to="/subscribe" color="primary">
                Subscribe
              </Button>
              <SchemeSwitch />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
