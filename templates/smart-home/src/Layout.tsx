import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import {
  Avatar,
  Badge,
  Button,
  Container,
  Dropdown,
  Icon,
  IconButton,
  Navbar,
  Popover,
  SkipLink,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle } from './blocks/color-scheme';
import { Ask } from './composites/Ask';
import { Mark } from './composites/Mark';
import { isIn, PLACES, TABS } from './composites/places';
import { Row, Rows } from './composites/Row';
import { count, useAlerts, useHome } from './home';

function Bell() {
  const alerts = useAlerts();
  const { run } = useHome();
  const [isOpen, setIsOpen] = useState(false);
  const words = alerts.length
    ? count(alerts.length, 'thing to look at', 'things to look at')
    : 'Nothing to look at';
  return (
    <Popover
      position="bottom-right"
      open={isOpen}
      onOpenChange={setIsOpen}
      contentClassName="bell-card"
      trigger={
        <IconButton
          color="ghost"
          aria-label={words}
          icon={
            <Badge
              dot
              overlap="circle"
              color="danger"
              invisible={!alerts.length}
            >
              <Icon name="bell" />
            </Badge>
          }
        />
      }
    >
      <Popover.Header>{words}</Popover.Header>
      <Popover.Body>
        {alerts.length ? (
          <Rows>
            {alerts.map(({ id, icon, title, text, to, fix }) => (
              <Row
                key={id}
                icon={icon}
                isTiled
                isWarning
                name={
                  <Link to={to} onClick={() => setIsOpen(false)}>
                    {title}
                  </Link>
                }
                note={text}
              >
                {fix && (
                  <Button
                    onClick={() => {
                      setIsOpen(false);
                      void run(fix.changes, fix.reason);
                    }}
                  >
                    {fix.label}
                  </Button>
                )}
              </Row>
            ))}
          </Rows>
        ) : (
          <p className="quiet">
            Doors, water, smoke and batteries are all as they should be.
          </p>
        )}
      </Popover.Body>
    </Popover>
  );
}

const More = ({ places }: { places: typeof PLACES }) => {
  const navigate = useNavigate();
  return places.map(({ to, name, icon }) => (
    <Dropdown.Item key={to} onClick={() => void navigate(to)}>
      <Icon name={icon} className="item-icon" />
      {name}
    </Dropdown.Item>
  ));
};

export function Layout() {
  const { pathname } = useLocation();
  const more = PLACES.filter(({ to }) => !TABS.includes(to));
  const isMore = more.some(({ to }) => isIn(to, pathname));
  // The phone's bar stands over the page's foot, which the page makes room for.
  useEffect(() => {
    document.documentElement.classList.add('has-tabs');
    return () => document.documentElement.classList.remove('has-tabs');
  }, []);
  return (
    <>
      <SkipLink href="#main">Skip to the page</SkipLink>
      <header className="site-head">
        <Container className="site-row">
          <Link to="/" className="brand">
            <Mark />
            Candlewren
          </Link>
          <nav className="site-nav" aria-label="Main">
            {PLACES.filter(place => !place.isMore).map(({ to, name }) => (
              <Link
                key={to}
                to={to}
                aria-current={isIn(to, pathname) ? 'page' : undefined}
              >
                {name}
              </Link>
            ))}
          </nav>
          <div className="site-tools">
            <Ask />
            <Bell />
            <SchemeToggle className="scheme" />
            <Dropdown
              right
              className="account"
              label="Casey Miller’s account"
              icon={<Avatar initials="CM" size={36} color="primary" />}
            >
              <More places={PLACES.filter(place => place.isMore)} />
            </Dropdown>
          </div>
        </Container>
      </header>
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <Navbar fixed="bottom" className="tabs-bar" aria-label="Pages">
        {TABS.map(tab => {
          const place = PLACES.find(({ to }) => to === tab)!;
          return (
            <Link
              key={tab}
              to={tab}
              className="tab"
              aria-current={isIn(tab, pathname) ? 'page' : undefined}
            >
              <Icon name={place.icon} />
              {place.name}
            </Link>
          );
        })}
        <Dropdown
          up
          right
          className={`tab-more${isMore ? ' is-here' : ''}`}
          label={
            <span className="tab">
              <Icon name="bars" />
              More
            </span>
          }
        >
          <More places={more} />
        </Dropdown>
      </Navbar>
    </>
  );
}
