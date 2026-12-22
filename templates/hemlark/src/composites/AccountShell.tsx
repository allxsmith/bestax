import type { ReactNode } from 'react';
import { Form, Link } from 'react-router';
import {
  Avatar,
  Block,
  Button,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  Menu,
  Section,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';

const PAGES = [
  { label: 'Orders', to: '/account/orders', icon: 'box' },
  { label: 'Addresses', to: '/account/addresses', icon: 'location-dot' },
  { label: 'Saved', to: '/saved', icon: 'heart' },
  { label: 'Repairs', to: '/repairs', icon: 'scissors' },
  {
    label: 'Sign-in and security',
    to: '/account/security',
    icon: 'shield-halved',
  },
];

/** The account's pages: who is signed in and the menu, beside the page itself. */
export function AccountShell({
  current,
  children,
}: {
  current: 'Orders' | 'Addresses';
  children: ReactNode;
}) {
  const user = useSession()?.user;
  if (!user) return null;
  return (
    <Section>
      <Container>
        <Columns gap="6">
          <Column sizeTablet="one-third" sizeDesktop="3">
            <Flex alignItems="center" gap="3" mb="5">
              <Avatar
                name={user.name}
                color="primary"
                size="48x48"
                aria-hidden="true"
              />
              <Block mb="0">
                <Strong display="block">Hi, {user.name.split(' ')[0]}</Strong>
                <Span textSize="7" textColor="grey">
                  {user.email}
                </Span>
              </Block>
            </Flex>
            <Menu aria-label="Account">
              <Menu.List>
                {PAGES.map(({ label, to, icon }) => (
                  <Menu.Item
                    key={to}
                    as={Link}
                    to={to}
                    active={label === current}
                    icon={<Icon name={icon} />}
                  >
                    {label}
                  </Menu.Item>
                ))}
              </Menu.List>
            </Menu>
            <Form method="post" action="/sign-out">
              <Button type="submit" size="small" mt="4">
                <Icon name="right-from-bracket" />
                <span>Sign out</span>
              </Button>
            </Form>
          </Column>
          <Column>{children}</Column>
        </Columns>
      </Container>
    </Section>
  );
}
