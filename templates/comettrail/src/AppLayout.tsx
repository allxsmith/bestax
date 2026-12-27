import { Outlet, useLoaderData, useNavigate, useSubmit } from 'react-router';
import { Block, Dropdown, Icon } from '@allxsmith/bestax-bulma';
import {
  AccountMenu,
  AppShell,
  Notifications,
  SearchButton,
  type NavGroup,
} from './blocks/app-shell';
import { useSession } from './blocks/auth-kit';
import { SchemeToggle } from './blocks/color-scheme';
import { DemoNote, DemoTag, ResetButton } from './blocks/fintech-kit';
import { LiveToggle } from './blocks/live-data';
import { exchangeApi } from './api';
import { AppBrand } from './composites/Brand';
import { useFills } from './composites/useFills';
import { COINS, writeCoins } from './data/coins';
import { isToday, writeDate } from './data/days';

// The signed-in frame: the app shell with the exchange's nav, its search
// over coins and pages, the clock's switch, the bell, and the account.
export async function layoutLoader() {
  return exchangeApi.account();
}

export function AppLayout() {
  const { orders } = useLoaderData<typeof layoutLoader>();
  useFills(orders);
  const session = useSession();
  const navigate = useNavigate();
  const submit = useSubmit();
  const open = orders.filter(({ status }) => status === 'open').length;

  const nav: NavGroup[] = [
    {
      label: 'Trade',
      items: [
        { to: '/app', label: 'Dashboard', icon: 'gauge-high', end: true },
        {
          to: '/app/markets',
          label: 'Markets',
          icon: 'chart-line',
          count: COINS.length,
        },
        {
          to: '/app/trade/BMTH',
          label: 'Trade',
          icon: 'right-left',
        },
        { to: '/app/orders', label: 'Orders', icon: 'list-check', count: open },
      ],
    },
    {
      label: 'Money',
      items: [
        { to: '/app/wallets', label: 'Wallets', icon: 'wallet' },
        { to: '/app/deposit', label: 'Deposit', icon: 'arrow-down' },
        { to: '/app/withdraw', label: 'Withdraw', icon: 'arrow-up' },
        { to: '/app/history', label: 'History', icon: 'clock-rotate-left' },
      ],
    },
    {
      label: 'Account',
      items: [
        { to: '/app/card', label: 'Card', icon: 'credit-card' },
        {
          to: '/app/account/security',
          label: 'Security',
          icon: 'shield-halved',
        },
      ],
    },
  ];

  return (
    <AppShell
      brand={<AppBrand />}
      home="/app"
      nav={nav}
      navFooter={
        <DemoNote action={<ResetButton onReset={exchangeApi.reset} />}>
          Every account, coin and figure is made up in your browser, and prices
          tick on a timer.
        </DemoNote>
      }
      search={
        <SearchButton
          placeholder="Search coins and pages"
          actions={[
            ...COINS.map(({ symbol, name }) => ({
              id: `/app/trade/${symbol}`,
              label: `${name} (${symbol})`,
              group: 'Coins',
              icon: <Icon name="coins" />,
            })),
            ...nav.flatMap(group =>
              group.items
                .filter(({ to }) => !to.startsWith('/app/trade'))
                .map(item => ({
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
            notices={orders
              .filter(({ status }) => status === 'filled')
              .slice(0, 4)
              .map(({ id, side, amount, symbol, price, when }) => ({
                id,
                icon: side === 'buy' ? 'arrow-down' : 'arrow-up',
                color: side === 'buy' ? 'success' : 'info',
                text: `${side === 'buy' ? 'Bought' : 'Sold'} ${writeCoins(amount)} ${symbol} at ${price} DDLR.`,
                when: writeDate(when),
                unread: isToday(when),
              }))}
          />
          <Block mb="0" displayMobile="none">
            <SchemeToggle />
          </Block>
          <AccountMenu
            name={session?.user.name ?? 'Signed in'}
            detail="Demo trader"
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
      <Outlet />
    </AppShell>
  );
}
