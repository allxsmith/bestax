import { useCallback, useState } from 'react';
import { Outlet, useLoaderData, useNavigate, useSubmit } from 'react-router';
import { Block, Dropdown, Icon } from '@allxsmith/bestax-bulma';
import {
  AccountMenu,
  AppShell,
  Notifications,
  SearchButton,
  type NavGroup,
} from './blocks/app-shell';
import { PageResult, useSession } from './blocks/auth-kit';
import { SchemeToggle } from './blocks/color-scheme';
import { DemoNote, DemoTag, ResetButton, money } from './blocks/fintech-kit';
import { LiveToggle } from './blocks/live-data';
import { brokerApi } from './api';
import { AppBrand } from './composites/Brand';
import { Fills } from './composites/Fills';
import { dateBack } from './data/days';
import { LISTED } from './data/stocks';

const NAV: NavGroup[] = [
  {
    label: 'Invest',
    items: [
      { to: '/app', label: 'Portfolio', icon: 'chart-pie', end: true },
      {
        to: '/app/stocks',
        label: 'Stocks',
        icon: 'chart-line',
        count: LISTED.length,
      },
      { to: '/app/watchlists', label: 'Watchlists', icon: 'star' },
      { to: '/app/activity', label: 'Activity', icon: 'clock-rotate-left' },
    ],
  },
  {
    label: 'Money',
    items: [
      { to: '/app/transfers', label: 'Transfers', icon: 'building-columns' },
      { to: '/app/tax', label: 'Tax documents', icon: 'file-invoice-dollar' },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/app/card', label: 'Card', icon: 'credit-card' },
      { to: '/app/plan', label: 'Plan', icon: 'tags' },
      { to: '/app/account/security', label: 'Security', icon: 'shield-halved' },
    ],
  },
];

// The signed-in frame: the app shell with the brokerage's nav, its search
// over stocks and pages, the clock's switch, the bell, and the account.
export async function layoutLoader() {
  return brokerApi.account();
}

export function AppLayout() {
  const { trades, waiting } = useLoaderData<typeof layoutLoader>();
  const session = useSession();
  const navigate = useNavigate();
  const submit = useSubmit();
  // One place for what an order came to, so the ticket's word and a fill's a
  // moment later never cover each other.
  const [said, setSaid] = useState<{ text: string }>();
  const say = useCallback((text: string) => setSaid({ text }), []);

  return (
    <AppShell
      brand={<AppBrand />}
      home="/app"
      nav={NAV}
      navFooter={
        <DemoNote action={<ResetButton onReset={brokerApi.reset} />}>
          Every company, share and figure is made up in your browser, and prices
          tick on a timer.
        </DemoNote>
      }
      search={
        <SearchButton
          placeholder="Search stocks and pages"
          actions={[
            ...LISTED.map(({ symbol, name }) => ({
              id: `/app/stocks/${symbol}`,
              label: `${name} (${symbol})`,
              group: 'Stocks',
              icon: <Icon name="building" />,
            })),
            ...NAV.flatMap(group =>
              group.items.map(item => ({
                id: item.to,
                label: item.label,
                group: 'Pages',
                icon: <Icon name={item.icon} />,
              }))
            ),
          ]}
          onSelect={to => navigate(to)}
        />
      }
      actions={
        <>
          <Block mb="0" mr="2" displayMobile="none">
            <DemoTag />
          </Block>
          {/* A phone's header has no room for it, so it's over the page there. */}
          <Block mb="0" displayMobile="none">
            <LiveToggle />
          </Block>
          <Notifications
            footer={
              trades.length
                ? undefined
                : 'Nothing yet. Your trades show up here.'
            }
            notices={trades
              .slice(0, 4)
              .map(({ id, side, shares, symbol, price, when, date }) => ({
                id,
                icon: side === 'buy' ? 'arrow-down' : 'arrow-up',
                color: side === 'buy' ? 'success' : 'info',
                text: `${side === 'buy' ? 'Bought' : 'Sold'} ${shares} ${symbol} at ${money(price)}.`,
                when,
                unread: date === dateBack(0),
              }))}
          />
          <Block mb="0" displayMobile="none">
            <SchemeToggle />
          </Block>
          <AccountMenu
            name={session?.user.name ?? 'Signed in'}
            detail="Demo investor"
          >
            <Dropdown.Item
              as="button"
              onClick={() => navigate('/app/account/security')}
            >
              <Icon name="shield-halved" mr="2" />
              Security
            </Dropdown.Item>
            <Dropdown.Divider />
            <Dropdown.Item
              as="button"
              onClick={() =>
                submit(null, { method: 'post', action: '/sign-out' })
              }
            >
              <Icon name="right-from-bracket" mr="2" />
              Sign out
            </Dropdown.Item>
          </AccountMenu>
        </>
      }
    >
      <Block mb="4" displayTablet="none">
        <LiveToggle />
      </Block>
      <Fills waiting={waiting} onFill={say} />
      <PageResult answer={said} notice={said?.text} />
      <Outlet context={say} />
    </AppShell>
  );
}
