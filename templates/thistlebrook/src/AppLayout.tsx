import { useState } from 'react';
import {
  Link,
  Outlet,
  useLocation,
  useLoaderData,
  useNavigate,
  useSubmit,
} from 'react-router';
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
import { clearDraft } from './blocks/step-form';
import { bankApi } from './api';
import { APPLICATION_DRAFT } from './composites/application';
import { AppBrand } from './composites/Brand';

// The signed-in frame: the app shell with the bank's nav, its search over
// payments, payees and pages, the bell, the account, and the demo's notes.
export async function layoutLoader() {
  return bankApi.layout();
}

// Puts the bank back as it started: the card, the points, what was moved or
// paid, the budgets, the alerts and any half-filled application. The accounts
// stay, so a visitor stays signed in.
async function resetBank() {
  await bankApi.resetData();
  clearDraft(APPLICATION_DRAFT);
}

export function AppLayout() {
  const { cards, payees, notices } = useLoaderData<typeof layoutLoader>();
  const session = useSession();
  const navigate = useNavigate();
  const { key } = useLocation();
  const [resets, setResets] = useState(0);
  const submit = useSubmit();
  const reset = async () => {
    await resetBank();
    setResets(count => count + 1);
  };
  const unread = notices.filter(notice => notice.unread).length;

  const nav: NavGroup[] = [
    {
      label: 'Overview',
      items: [{ to: '/app', label: 'Home', icon: 'house', end: true }],
    },
    {
      label: 'Money',
      items: [
        {
          to: '/app/accounts/checking',
          label: 'Checking',
          icon: 'building-columns',
        },
        { to: '/app/accounts/savings', label: 'Savings', icon: 'piggy-bank' },
        { to: '/app/move', label: 'Move money', icon: 'right-left' },
        { to: '/app/bills', label: 'Pay bills', icon: 'file-invoice' },
      ],
    },
    {
      label: 'Cards',
      items: [
        {
          to: '/app/cards',
          label: 'Cards',
          icon: 'credit-card',
          count: cards,
          end: true,
        },
        { to: '/app/rewards', label: 'Rewards', icon: 'gift' },
        {
          to: '/app/statements',
          label: 'Statements',
          icon: 'file-invoice-dollar',
        },
        {
          to: '/app/cards/autopay',
          label: 'Autopay',
          icon: 'calendar-check',
        },
      ],
    },
    {
      label: 'Insights',
      items: [
        { to: '/app/budgets', label: 'Budgets', icon: 'chart-pie' },
        {
          to: '/app/alerts',
          label: 'Alerts',
          icon: 'bell',
          count: unread || undefined,
        },
      ],
    },
    {
      label: 'Account',
      items: [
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
        <DemoNote action={<ResetButton onReset={reset} />}>
          Every account, card and figure is made up in your browser.
        </DemoNote>
      }
      search={
        <SearchButton
          placeholder="Search payments and pages"
          actions={[
            ...nav.flatMap(group =>
              group.items.map(item => ({
                id: item.to,
                label: item.label,
                group: 'Pages',
                icon: <Icon name={item.icon} />,
              }))
            ),
            ...payees.map(payee => ({
              id: `/app#${payee.id}`,
              label: payee.title,
              group: 'Payments',
              icon: <Icon name="receipt" />,
            })),
          ]}
          onSelect={to => navigate(to)}
        />
      }
      actions={
        <>
          <Block mb="0" mr="2" displayMobile="none">
            <DemoTag />
          </Block>
          {/* Following a link closes the bell's list, to this page too. */}
          <Notifications
            key={key}
            notices={notices.slice(0, 4)}
            footer={<Link to="/app/alerts">All alerts</Link>}
          />
          <Block mb="0" displayMobile="none">
            <SchemeToggle />
          </Block>
          <AccountMenu
            name={session?.user.name ?? 'Signed in'}
            detail="Personal"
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
      {/* A page starts over after a reset, with what it last said gone. */}
      <Outlet key={resets} />
    </AppShell>
  );
}
