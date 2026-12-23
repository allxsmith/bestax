// The navbar: the brand, a search over the markets, the pages, and the
// signed-in person's balance, alerts and account. The site-navbar block has
// links and buttons but no room for a balance or a search, so this is its own.
import { useState } from 'react';
import { Link, useLocation, useNavigate, useSubmit } from 'react-router';
import {
  Avatar,
  Block,
  Button,
  Command,
  Container,
  Dropdown,
  Flex,
  Icon,
  IconButton,
  Navbar,
  Paragraph,
  Popover,
  Span,
  Strong,
  Tabs,
} from '@allxsmith/bestax-bulma';
import { marketApi } from '../api.ts';
import { useAccount, useSummary } from '../account.ts';
import { useSession } from '../blocks/auth-kit';
import { SchemeToggle } from '../blocks/color-scheme';
import { useChange } from '../blocks/fintech-kit';
import { useLive } from '../blocks/live-data';
import type { Summary } from '../data/account.ts';
import { until } from '../data/dates.ts';
import { moved } from '../data/engine.ts';
import { MARKETS, TOPICS, TOPIC_IDS, marketOf } from '../data/markets.ts';
import { Brand } from './Brand.tsx';
import { play } from './format.ts';
import { marketPath } from './marks.tsx';
import { ResetFailed } from './ResetFailed.tsx';

const PAGES = [
  { to: '/', label: 'Markets', icon: 'chart-simple' },
  { to: '/activity', label: 'Activity', icon: 'bolt' },
  { to: '/leaderboard', label: 'Leaderboard', icon: 'ranking-star' },
];

const SEARCH = MARKETS.map(market => ({
  id: marketPath(market),
  label: market.title,
  group: market.result ? 'Resolved' : TOPICS[market.topic].label,
  icon: <Icon name={market.icon} />,
  keywords: [market.place, ...market.outcomes.map(({ name }) => name)],
}));

/** A field on a wide window and a button on the rest, both opening the search. */
function Search() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  return (
    <>
      <Button
        displayTouch="none"
        textColor="grey"
        onClick={() => setOpen(true)}
        aria-keyshortcuts="Control+K Meta+K"
      >
        <Icon name="magnifying-glass" />
        <Span displayTouch="none">Search</Span>
      </Button>
      <Command.Dialog
        portal
        shortcut="mod+k"
        open={open}
        onOpenChange={setOpen}
        placeholder="Search markets"
        label="Search markets"
        actions={SEARCH}
        onSelect={to => {
          setOpen(false);
          void navigate(to);
        }}
      />
      <IconButton
        icon="magnifying-glass"
        color="text"
        aria-label="Search markets"
        displayDesktop="none"
        onClick={() => setOpen(true)}
      />
    </>
  );
}

/** What the account comes to and what of it is free, both play money. */
const Balance = ({ account }: { account: Summary }) => (
  <Flex gap="2" style={{ lineHeight: 1.25 }}>
    <Block mb="0">
      <Span display="block" textSize="7" textColor="grey">
        Portfolio
      </Span>
      <Strong>{play(account.total)}</Strong>
    </Block>
    <Block mb="0">
      <Span display="block" textSize="7" textColor="grey">
        Play cash
      </Span>
      <Strong textColor="success" colorShade="on-scheme">
        {play(account.cash)}
      </Strong>
    </Block>
  </Flex>
);

interface Alert {
  key: string;
  to: string;
  icon: string;
  text: string;
}

/** What is worth a look: winnings to claim, and moves in what is watched or held. */
function useAlerts(): Alert[] {
  const account = useAccount();
  const sums = useSummary();
  const { tick } = useLive();
  if (!account || !sums) return [];
  const mine = new Set([
    ...account.watched,
    ...sums.positions.map(({ market }) => market.id),
  ]);
  const moves = [...mine].flatMap(id => {
    const market = marketOf(id);
    if (!market || market.result) return [];
    const by = moved(market, tick);
    const most = by.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0);
    if (Math.abs(most) < 5) return [];
    return [
      {
        key: `move-${id}`,
        to: marketPath(market),
        icon: most > 0 ? 'arrow-trend-up' : 'arrow-trend-down',
        text: `${market.title} ${most > 0 ? 'Up' : 'Down'} ${Math.abs(most)} points since yesterday.`,
      },
    ];
  });
  const soon = [...mine].flatMap(id => {
    const market = marketOf(id);
    if (!market || market.result || market.closes > 5) return [];
    return [
      {
        key: `soon-${id}`,
        to: marketPath(market),
        icon: 'hourglass-half',
        text: `${market.title} Closes: ${until(market.closes).toLowerCase()}.`,
      },
    ];
  });
  const won = sums.settled
    .filter(({ value }) => value > 0)
    .map(({ key, market, value }) => ({
      key: `won-${key}`,
      to: marketPath(market),
      icon: 'trophy',
      text: `${market.title} It went your way: ${play(value)} to claim.`,
    }));
  return [...won, ...soon, ...moves];
}

function Bell() {
  const alerts = useAlerts();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  return (
    <Popover
      position="bottom-right"
      ariaLabel="Alerts"
      open={open}
      onOpenChange={setOpen}
      trigger={
        <IconButton
          icon="bell"
          color="text"
          aria-label={alerts.length ? `Alerts, ${alerts.length}` : 'Alerts'}
        />
      }
    >
      <Flex as="ul" role="list" flexDirection="column" gap="0.5">
        {alerts.map(({ key, to, icon, text }) => (
          <li key={key}>
            <Block mb="0">
              <Button
                color="text"
                isFullwidth
                display="flex"
                justifyContent="flex-start"
                style={{
                  whiteSpace: 'normal',
                  height: 'auto',
                  textAlign: 'start',
                }}
                onClick={() => {
                  setOpen(false);
                  void navigate(to);
                }}
              >
                <Icon name={icon} textColor="grey" />
                <Span textSize="7">{text}</Span>
              </Button>
            </Block>
          </li>
        ))}
      </Flex>
      {!alerts.length && (
        <Paragraph textSize="7">
          Nothing new. Watch a market, and its moves turn up here.
        </Paragraph>
      )}
    </Popover>
  );
}

function AccountMenu({ name }: { name: string }) {
  const navigate = useNavigate();
  const submit = useSubmit();
  const { error, run } = useChange();
  const items = [
    { label: 'Portfolio', icon: 'wallet', go: () => navigate('/portfolio') },
    {
      label: 'Watched markets',
      icon: 'bookmark',
      go: () => navigate('/?status=watched'),
    },
    {
      label: 'Security',
      icon: 'shield-halved',
      go: () => navigate('/account/security'),
    },
    {
      label: 'Reset the demo',
      icon: 'rotate-left',
      go: () => run(() => marketApi.reset()),
    },
    {
      label: 'Sign out',
      icon: 'right-from-bracket',
      go: () => submit(null, { method: 'post', action: '/sign-out' }),
    },
  ];
  return (
    <>
      <Dropdown
        right
        label={
          <>
            <Avatar name={name} size="24x24" color="primary" aria-hidden />
            <Span visibility="sr-only">{name}, your account</Span>
          </>
        }
      >
        {items.map(({ label, icon, go }) => (
          <Dropdown.Item as="button" key={label} onClick={() => void go()}>
            <Icon name={icon} mr="2" />
            {label}
          </Dropdown.Item>
        ))}
      </Dropdown>
      <ResetFailed why={error} />
    </>
  );
}

export function SiteNav() {
  const { pathname, key } = useLocation();
  // The menu is open on one page, so going anywhere from it closes it, and
  // coming back finds it closed.
  const [openOn, setOpenOn] = useState<string>();
  const open = openOn === key;
  if (openOn !== undefined && !open) setOpenOn(undefined);
  const session = useSession();
  const sums = useSummary();
  const pages = session
    ? PAGES
    : [
        ...PAGES,
        {
          to: '/how-it-works',
          label: 'How it works',
          icon: 'circle-question',
        },
      ];
  const at = (to: string) =>
    to === '/'
      ? pathname === '/' || pathname.startsWith('/markets/')
      : pathname === to;
  return (
    <>
      <Navbar aria-label="Main" hasShadow>
        <Container>
          <Navbar.Brand>
            <Navbar.Item as={Link} to="/">
              <Brand />
            </Navbar.Item>
            {sums && (
              <Navbar.Item
                as={Link}
                to="/portfolio"
                ml="auto"
                displayDesktop="none"
                px="2"
              >
                <Span textSize="7" textAlign="right">
                  Play cash
                  <Strong display="block">{play(sums.cash)}</Strong>
                </Span>
              </Navbar.Item>
            )}
            <Navbar.Burger
              active={open}
              aria-controls="main-menu"
              ml={sums ? '0' : undefined}
              onClick={() => setOpenOn(open ? undefined : key)}
            />
          </Navbar.Brand>
          <Navbar.Menu id="main-menu" active={open}>
            <Navbar.Start>
              {pages.map(({ to, label, icon }) => (
                <Navbar.Item
                  key={to}
                  as={Link}
                  to={to}
                  aria-current={at(to) ? 'page' : undefined}
                  textColor={at(to) ? 'primary' : undefined}
                  colorShade={at(to) ? 'on-scheme' : undefined}
                  textWeight={at(to) ? 'semibold' : undefined}
                  onClick={() => setOpenOn(undefined)}
                >
                  <Icon
                    name={icon}
                    size="small"
                    displayDesktopOnly={session ? undefined : 'none'}
                  />
                  {label}
                </Navbar.Item>
              ))}
            </Navbar.Start>
            <Navbar.End>
              {session && sums && (
                <Navbar.Item
                  as={Link}
                  to="/portfolio"
                  aria-current={pathname === '/portfolio' ? 'page' : undefined}
                  onClick={() => setOpenOn(undefined)}
                >
                  <Balance account={sums} />
                </Navbar.Item>
              )}
              <Navbar.Item as="div">
                <Flex
                  alignItems="center"
                  gap={session ? '0.5' : '1'}
                  flexWrap="wrap"
                >
                  <Search />
                  {session && <Bell />}
                  <SchemeToggle />
                  {session ? (
                    <AccountMenu name={session.user.name} />
                  ) : (
                    <>
                      <Button as={Link} to="/sign-in">
                        Sign in
                      </Button>
                      <Button as={Link} to="/sign-up" color="primary">
                        Sign up
                      </Button>
                    </>
                  )}
                </Flex>
              </Navbar.Item>
            </Navbar.End>
          </Navbar.Menu>
        </Container>
      </Navbar>
      {pathname === '/' && <TopicStrip />}
    </>
  );
}

const TOPIC_LINKS = [
  { to: '/', label: 'Trending', icon: 'arrow-trend-up' },
  { to: '/?sort=new', label: 'New', icon: 'wand-magic-sparkles' },
  ...TOPIC_IDS.map(id => ({
    to: `/?topic=${id}`,
    label: TOPICS[id].label,
    icon: TOPICS[id].icon,
  })),
  { to: '/?status=resolved', label: 'Resolved', icon: 'circle-check' },
];

/** The topics, as links that look like tabs. They scroll sideways on a phone. */
function TopicStrip() {
  const { pathname, search } = useLocation();
  const here = pathname + search;
  return (
    <Block role="navigation" aria-label="Topics" mb="0">
      <Container>
        <Tabs mb="0">
          <Tabs.List>
            {TOPIC_LINKS.map(({ to, label, icon }) => (
              <Tabs.Item key={to} active={here === to}>
                <Link to={to} aria-current={here === to ? 'page' : undefined}>
                  <Icon name={icon} size="small" />
                  <Span>{label}</Span>
                </Link>
              </Tabs.Item>
            ))}
          </Tabs.List>
        </Tabs>
      </Container>
    </Block>
  );
}
