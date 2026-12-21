import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import {
  Button,
  Column,
  Columns,
  Flex,
  Icon,
  Menu,
  Sidebar,
  Stack,
  Title,
} from '@allxsmith/bestax-bulma';
import { DocPage } from './Page.tsx';
import { useNarrow } from './useNarrow.ts';

const TABS = [
  { to: '/app/settings', label: 'General', icon: 'sliders' },
  {
    to: '/app/settings/memory',
    label: 'Memory and instructions',
    icon: 'bookmark',
  },
  { to: '/app/settings/usage', label: 'Usage', icon: 'gauge' },
  { to: '/app/settings/billing', label: 'Billing', icon: 'credit-card' },
  { to: '/app/settings/team', label: 'Team', icon: 'users' },
  {
    to: '/app/account/security',
    label: 'Account and security',
    icon: 'user-shield',
  },
];

/** The settings' pages as a Menu of links, the open one marked. */
function SettingsMenu({ onPick }: { onPick?: () => void }) {
  const { pathname } = useLocation();
  return (
    <Menu>
      <Menu.List>
        {TABS.map(tab => (
          <Menu.Item
            key={tab.to}
            as={Link}
            to={tab.to}
            icon={<Icon name={tab.icon} />}
            active={pathname === tab.to}
            aria-current={pathname === tab.to ? 'page' : undefined}
            onClick={onPick}
          >
            {tab.label}
          </Menu.Item>
        ))}
      </Menu.List>
    </Menu>
  );
}

/**
 * The frame every settings page sits in: the pages' links down the side on
 * a wide screen, and behind a button on a narrow one, where they slide in
 * as a Sidebar, then the page's panels.
 */
export function SettingsShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const narrow = useNarrow();
  const [open, setOpen] = useState(false);
  const current = TABS.find(tab => tab.to === pathname) ?? TABS[0];
  return (
    <DocPage width="64rem">
      <Title as="h2" size="3" mb="5">
        Settings
      </Title>
      {narrow && (
        <>
          <Button
            isFullwidth
            mb="4"
            justifyContent="flex-start"
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
          >
            <Icon name={current.icon} />
            <span>{current.label}</span>
            <Icon name="chevron-down" size="small" ml="auto" />
          </Button>
          <Sidebar
            isOpen={open}
            onClose={() => setOpen(false)}
            aria-labelledby="settings-pages"
          >
            <Sidebar.Header>
              <Sidebar.Title id="settings-pages">Settings</Sidebar.Title>
              <Sidebar.Close onClick={() => setOpen(false)} />
            </Sidebar.Header>
            <Sidebar.Body>
              <SettingsMenu onPick={() => setOpen(false)} />
            </Sidebar.Body>
          </Sidebar>
        </>
      )}
      <Columns gap="6">
        {!narrow && (
          <Column size="one-quarter">
            <Flex as="nav" flexDirection="column" aria-label="Settings">
              <SettingsMenu />
            </Flex>
          </Column>
        )}
        <Column style={{ minWidth: 0 }}>
          <Stack gap="5">{children}</Stack>
        </Column>
      </Columns>
    </DocPage>
  );
}
