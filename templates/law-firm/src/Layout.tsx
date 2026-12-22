import { useEffect } from 'react';
import { Outlet, ScrollRestoration, useMatches } from 'react-router';
import {
  Block,
  Button,
  Container,
  Icon,
  Section,
  Span,
  Strong,
  Theme,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { NoticeBar } from './blocks/notice-bar';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';
import { ConsultButton } from './composites/ConsultButton';
import { Note } from './composites/Note';
import { AREAS, FIRM, NAV, OFFICES } from './content';

/** The browser tab takes the deepest page's title. */
function usePageTitle() {
  const matches = useMatches();
  const title = matches
    .map(match => (match.handle as { title?: string } | undefined)?.title)
    .filter(Boolean)
    .pop();
  useEffect(() => {
    document.title = title ? `${title} - ${FIRM.name}` : FIRM.name;
  }, [title]);
}

/** What the site is, over the footer of every page. */
function Disclaimer() {
  return (
    <Section bgColor="scheme-main-bis" pb="0">
      <Container>
        <Note mb="0">
          <Strong textColor="inherit">
            This is a template, not a law firm.
          </Strong>{' '}
          {FIRM.name}, its attorneys, offices and clients are invented. Nothing
          on this site is legal advice, and sending a message through it creates
          no attorney-client relationship.
        </Note>
      </Container>
    </Section>
  );
}

/** Every page: the demo notice, the navbar, the page and the footer. */
export function Layout() {
  const { mode } = useColorMode();
  usePageTitle();
  return (
    <Theme isRoot colorMode={mode}>
      <NoticeBar
        lead="Demo site."
        short="An invented firm, and not legal advice."
        link={{ label: 'About this template', href: 'https://bestax.io' }}
      >
        {FIRM.name} and everyone on this site are invented, and nothing here is
        legal advice.
      </NoticeBar>
      <SiteNavbar
        brand={<Brand />}
        links={NAV}
        contained
        touchActions={<SchemeToggle />}
        actions={
          <>
            {/* The bar has room for the number from the widescreen up. */}
            <Block mb="0" displayDesktopOnly="none">
              <Button
                as="a"
                href={FIRM.phoneHref}
                color="ghost"
                textColor="inherit"
              >
                <Icon name="phone" textColor="warning" colorShade="on-scheme" />
                <span>{FIRM.phone}</span>
              </Button>
            </Block>
            {/* Beside the burger on a phone and tablet, so only here from the desktop up. */}
            <Span visibilityTouch="hidden">
              <SchemeToggle />
            </Span>
            <ConsultButton />
          </>
        }
      />
      <main id="main">
        <Outlet />
      </main>
      <Disclaimer />
      <SiteFooter
        brand={<Brand />}
        about={`Steady counsel for families and growing businesses in ${FIRM.city} since 1987.`}
        columns={[
          {
            title: 'Practice areas',
            items: AREAS.map(area => ({
              label: area.short,
              to: `/practice-areas/${area.slug}`,
            })),
          },
          {
            title: 'The firm',
            items: [
              { label: 'Attorneys', to: '/attorneys' },
              { label: 'Insights', to: '/insights' },
              { label: 'Request a consultation', to: '/contact' },
              { label: FIRM.phone, icon: 'phone', href: FIRM.phoneHref },
              {
                label: FIRM.email,
                icon: 'envelope',
                href: `mailto:${FIRM.email}`,
              },
            ],
          },
          {
            title: 'Offices',
            items: OFFICES.map(({ street, city }) => ({
              label: `${street}, ${city}`,
              icon: 'location-dot',
            })),
          },
        ]}
        copyright={`© 2026 ${FIRM.name}. An invented firm, made for a bestax template.`}
      />
      <ScrollRestoration />
    </Theme>
  );
}
