import { Outlet, useMatches, useNavigate, useSubmit } from 'react-router';
import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Dropdown,
  Icon,
  Paragraph,
  Span,
} from '@allxsmith/bestax-bulma';
import { AccountMenu, AppShell, type NavGroup } from './blocks/app-shell';
import { useSession } from './blocks/auth-kit';
import { SchemeToggle } from './blocks/color-scheme';
import { Brand } from './composites/Brand';
import { SALON } from './data/salon';
import { resetSalon } from './data/store';

const NAV: NavGroup[] = [
  {
    label: 'Front desk',
    items: [
      { to: '/desk', label: 'Today', icon: 'calendar-day', end: true },
      { to: '/desk/clients', label: 'Clients', icon: 'user-group' },
      { to: '/desk/hours', label: 'Hours', icon: 'clock' },
    ],
  },
];

/** The desk's frame: a rail of its three pages, and the account's menu. */
export function DeskLayout() {
  const session = useSession();
  const navigate = useNavigate();
  const submit = useSubmit();
  const [said, setSaid] = useState('');
  // Starts the page over with the book, so a form in it holds nothing old.
  const [resets, setResets] = useState(0);
  const title = useMatches()
    .map(match => (match.handle as { title?: string } | undefined)?.title)
    .filter(Boolean)
    .pop();
  useEffect(() => {
    document.title = `${title ?? 'Front desk'} - ${SALON.name}`;
  }, [title]);
  return (
    <AppShell
      brand={<Brand compact size={32} />}
      home="/desk"
      nav={NAV}
      defaultCollapsed
      navFooter={
        <Box
          shadow="shadowless"
          bgColor="info"
          backgroundColorShade="soft"
          p="3"
          mt="5"
          mb="0"
        >
          <Paragraph textSize="7" mb="2">
            Every client and visit is made up, and kept in your browser.
          </Paragraph>
          <Button
            size="small"
            onClick={() => {
              resetSalon();
              setResets(resets + 1);
              setSaid('The book is back as it started.');
            }}
          >
            <Icon name="rotate-left" />
            <span>Reset the book</span>
          </Button>
          <Span display="block" role="status" textSize="7" mt="1">
            {said}
          </Span>
        </Box>
      }
      actions={
        <>
          <SchemeToggle />
          <AccountMenu name={session?.user.name ?? ''} detail="Front desk">
            <Dropdown.Item as="button" onClick={() => void navigate('/')}>
              <Icon name="store" mr="2" />
              The salon's site
            </Dropdown.Item>
            <Dropdown.Item
              as="button"
              onClick={() => void navigate('/my-visits')}
            >
              <Icon name="calendar-check" mr="2" />
              My own visits
            </Dropdown.Item>
            <Dropdown.Item
              as="button"
              onClick={() => void navigate('/desk/account/security')}
            >
              <Icon name="shield-halved" mr="2" />
              Security
            </Dropdown.Item>
            <Dropdown.Divider />
            <Dropdown.Item
              as="button"
              onClick={() =>
                void submit(null, { method: 'post', action: '/sign-out' })
              }
            >
              <Icon name="right-from-bracket" mr="2" />
              Sign out
            </Dropdown.Item>
          </AccountMenu>
        </>
      }
    >
      <Outlet key={resets} />
    </AppShell>
  );
}
