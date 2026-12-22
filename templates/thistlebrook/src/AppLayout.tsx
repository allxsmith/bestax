import { useState } from 'react';
import {
  Outlet,
  useLoaderData,
  useNavigate,
  useRevalidator,
  useSubmit,
} from 'react-router';
import { Block, Button, Dropdown, Icon, Span } from '@allxsmith/bestax-bulma';
import {
  AccountMenu,
  AppShell,
  Notifications,
  SearchButton,
  type NavGroup,
} from './blocks/app-shell';
import { useSession } from './blocks/auth-kit';
import { SchemeToggle } from './blocks/color-scheme';
import { DemoNote, DemoTag } from './blocks/fintech-kit';
import { clearDraft } from './blocks/step-form';
import { bankApi } from './api';
import { APPLICATION_DRAFT } from './composites/application';
import { Brand } from './composites/Brand';

// The signed-in frame: the app shell with the bank's nav, its search over
// payments, payees and pages, the bell, the account, and the demo's notes.
export async function layoutLoader() {
  return bankApi.layout();
}

// Puts the bank back as it started: the card, its limits, the points and any
// half-filled application. The accounts stay, so a visitor stays signed in.
function ResetData() {
  const { revalidate } = useRevalidator();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      size="small"
      isLoading={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await bankApi.resetData();
          clearDraft(APPLICATION_DRAFT);
          await revalidate();
        } finally {
          setBusy(false);
        }
      }}
    >
      <Icon name="rotate-left" />
      <Span>Reset the data</Span>
    </Button>
  );
}

export function AppLayout() {
  const { cards, payees, notices } = useLoaderData<typeof layoutLoader>();
  const session = useSession();
  const navigate = useNavigate();
  const submit = useSubmit();

  const nav: NavGroup[] = [
    {
      label: 'Overview',
      items: [{ to: '/app', label: 'Home', icon: 'house', end: true }],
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
      brand={<Brand tag="Bank" />}
      home="/app"
      nav={nav}
      navFooter={
        <DemoNote action={<ResetData />}>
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
          <Notifications notices={notices} />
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
      <Outlet />
    </AppShell>
  );
}
