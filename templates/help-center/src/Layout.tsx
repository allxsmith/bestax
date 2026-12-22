import { Link as RouterLink, Outlet, ScrollRestoration } from 'react-router';
import {
  Block,
  Button,
  Container,
  Flex,
  Icon,
  IconButton,
  Link,
  Strong,
  Theme,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';
import { ALERT, SITE, TOPICS } from './content';

/** What every traveler should know today, over the navbar. */
function Alert() {
  return (
    <Block
      role="region"
      aria-label="Travel alert"
      mb="0"
      p="3"
      bgColor="warning"
      backgroundColorShade="soft"
      textColor="warning"
      colorShade="on-scheme"
    >
      <Container>
        <Flex gap="2" flexWrap="wrap" alignItems="center">
          <Icon name="triangle-exclamation" />
          <Strong textColor="inherit">{ALERT.title}</Strong>
          <span>{ALERT.text}</span>
          <Link
            as={RouterLink}
            to={ALERT.to}
            textColor="current"
            textTransform="underlined"
          >
            Read more
          </Link>
        </Flex>
      </Container>
    </Block>
  );
}

const ContactButton = () => (
  <Button as={RouterLink} to="/contact" color="primary">
    <Icon name="headset" />
    <span>Contact us</span>
  </Button>
);

/** Every page: the alert, the navbar, the page, then the footer. */
export function Layout() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <Alert />
      <SiteNavbar
        contained
        brand={<Brand />}
        links={[
          { label: 'Baggage', to: '/topics/baggage' },
          { label: 'Bookings', to: '/topics/bookings' },
          { label: 'Refunds', to: '/topics/refunds' },
          { label: 'Flight status', to: '/flights' },
        ]}
        actions={
          <>
            <SchemeToggle />
            <ContactButton />
          </>
        }
        touchActions={
          <IconButton
            as={RouterLink}
            to="/search"
            icon={<Icon name="magnifying-glass" />}
            aria-label="Search help"
          />
        }
      />
      <main>
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about={SITE.about}
        columns={[
          {
            title: 'Topics',
            items: TOPICS.map(topic => ({
              label: topic.title,
              to: `/topics/${topic.id}`,
            })),
          },
          {
            title: 'Travel',
            items: [
              { label: 'Flight status', to: '/flights' },
              { label: 'Travel alerts', to: ALERT.to },
              { label: 'Flying with a pet', to: '/articles/pets' },
            ],
          },
          {
            title: 'Ask us',
            items: [
              { label: 'Contact us', to: '/contact' },
              { label: SITE.phone, href: 'tel:+155501427700', icon: 'phone' },
            ],
          },
        ]}
        copyright="© 2026 Skyfern Air, an invented airline. Fares, bags and rules on this site are examples."
      />
      <ScrollRestoration />
    </Theme>
  );
}
