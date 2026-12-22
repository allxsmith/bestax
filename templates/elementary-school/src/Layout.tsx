import { useEffect, useState } from 'react';
import {
  Link,
  Outlet,
  ScrollRestoration,
  useLocation,
  useMatches,
} from 'react-router';
import {
  Block,
  Button,
  Container,
  Flex,
  Icon,
  IconButton,
  IconText,
  Link as TextLink,
  Span,
  Theme,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { NoticeBar } from './blocks/notice-bar';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';
import { NAV, NEWS, SCHOOL } from './content';

/** The browser tab takes the page's title, or its story's. */
function usePageTitle() {
  const matches = useMatches();
  const last = matches.at(-1);
  const story = NEWS.find(({ slug }) => slug === last?.params.slug);
  const title =
    story?.title ?? (last?.handle as { title?: string } | undefined)?.title;
  useEffect(() => {
    document.title =
      title && title !== 'Home'
        ? `${title} - ${SCHOOL.name}`
        : `${SCHOOL.name} - a school on the hill in Kitefield`;
  }, [title]);
}

/** Over the navbar from a tablet up: the district, the phone and the absence line. */
function TopStrip() {
  return (
    <Block
      bgColor="primary"
      px="5"
      py="2"
      mb="0"
      textSize="7"
      displayMobile="none"
    >
      <Container>
        <Flex justifyContent="space-between" flexWrap="wrap" gap="2">
          <IconText textColor="white">
            <Icon name="building-columns" />
            <span>A school of {SCHOOL.district}</span>
          </IconText>
          <Flex gap="2">
            <TextLink href={SCHOOL.phoneHref} textColor="white">
              <IconText>
                <Icon name="phone" />
                <span>{SCHOOL.phone}</span>
              </IconText>
            </TextLink>
            <TextLink href={SCHOOL.attendanceHref} textColor="white">
              <IconText>
                <Icon name="user-clock" />
                <span>Report an absence</span>
              </IconText>
            </TextLink>
            <TextLink as={Link} to="/contact" textColor="white">
              <IconText>
                <Icon name="envelope" />
                <span>Contact</span>
              </IconText>
            </TextLink>
          </Flex>
        </Flex>
      </Container>
    </Block>
  );
}

const CLOSED = 'thimbleberry-notice';

/** The notice under the navbar, which stays closed for the visit once closed. */
function EarlyRelease() {
  const [closed, setClosed] = useState(() => {
    try {
      return sessionStorage.getItem(CLOSED) === 'closed';
    } catch {
      return false;
    }
  });
  if (closed) return null;
  return (
    <NoticeBar
      icon="bullhorn"
      lead="Early release Friday, Dec 18, at 12:20 PM."
      short="No school Dec 21 to Jan 1."
      onDismiss={() => {
        setClosed(true);
        try {
          sessionStorage.setItem(CLOSED, 'closed');
        } catch {
          // Storage is blocked, so it closes for this page only.
        }
      }}
    >
      Winter break runs Dec 21 to Jan 1, and school starts again Monday, Jan 4.
    </NoticeBar>
  );
}

/** Every page: the strip, the navbar, the page, then the footer. */
export function Layout() {
  const { mode } = useColorMode();
  const { pathname } = useLocation();
  usePageTitle();
  return (
    <Theme
      isRoot
      colorMode={mode}
      primaryH="202"
      primaryS="67%"
      primaryL="36%"
      linkH="202"
      linkS="67%"
      linkL="36%"
    >
      <TopStrip />
      <SiteNavbar
        contained
        brand={<Brand compact />}
        links={NAV}
        touchActions={
          <IconButton
            as="a"
            href={SCHOOL.phoneHref}
            color="ghost"
            aria-label="Call the office"
            icon={<Icon name="phone" />}
          />
        }
        actions={
          <>
            <SchemeToggle />
            <Button as={Link} to="/enroll" color="primary">
              <Icon name="seedling" />
              <span>Enroll</span>
            </Button>
          </>
        }
      />
      {pathname === '/' && <EarlyRelease />}
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about={SCHOOL.about}
        columns={[
          {
            title: 'Our school',
            items: [
              { label: 'News', to: '/news' },
              { label: 'Calendar', to: '/calendar' },
              { label: 'Staff directory', to: '/staff' },
              { label: 'Contact us', to: '/contact' },
            ],
          },
          {
            title: 'Families',
            items: [
              { label: 'Lunch menu', to: '/lunch' },
              { label: 'Before and after care', to: '/care' },
              { label: 'Family resources', to: '/families' },
              { label: 'Enroll', to: '/enroll' },
            ],
          },
          {
            title: 'Front office',
            items: [
              { label: SCHOOL.street, icon: 'location-dot' },
              { label: SCHOOL.phone, icon: 'phone', href: SCHOOL.phoneHref },
              {
                label: 'Report an absence',
                icon: 'user-clock',
                href: SCHOOL.attendanceHref,
              },
              {
                label: 'Email the office',
                icon: 'envelope',
                href: `mailto:${SCHOOL.email}`,
              },
              { label: SCHOOL.open, icon: 'clock' },
            ],
          },
        ]}
        copyright={
          <Span>
            © 2026 {SCHOOL.name}. An invented school in an invented town, made
            for a bestax template.
          </Span>
        }
      />
      <ScrollRestoration />
    </Theme>
  );
}
