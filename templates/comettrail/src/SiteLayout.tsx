import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { Button, Container, Section } from '@allxsmith/bestax-bulma';
import { SchemeToggle } from './blocks/color-scheme';
import { DemoBand, NotReal } from './blocks/fintech-kit';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';

const NAV = [
  { label: 'Markets', to: '/#markets' },
  { label: 'Trade', to: '/app/trade/BMTH' },
  { label: 'Card', to: '/#card' },
];

/** A link to a section, `/#markets`, scrolls to it once the page is there. */
function useScrollToSection() {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key]);
}

/** The public frame: the demo band, the navbar, the page, and the footer. */
export function SiteLayout() {
  useScrollToSection();
  return (
    <>
      <DemoBand>
        Comettrail is invented for a bestax template: no real accounts, coins or
        cards, and nothing you type leaves your browser.
      </DemoBand>
      <SiteNavbar
        brand={<Brand />}
        links={NAV}
        contained
        actions={
          <>
            <SchemeToggle />
            <Button as={Link} to="/sign-in" color="ghost">
              Sign in
            </Button>
            <Button as={Link} to="/sign-up" color="primary">
              Get started
            </Button>
          </>
        }
      />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about="Trade invented coins, earn them back. An invented exchange in a bestax template."
        columns={[
          {
            title: 'Exchange',
            items: [
              { label: 'Markets', to: '/#markets' },
              { label: 'Trade', to: '/app/trade/BMTH' },
            ],
          },
          {
            title: 'Card',
            items: [
              { label: 'The card', to: '/#card' },
              { label: 'Cashback', to: '/app/card' },
            ],
          },
          {
            title: 'Account',
            items: [
              { label: 'Sign in', to: '/sign-in' },
              { label: 'Terms of service', to: '/legal/terms' },
            ],
          },
        ]}
        copyright="© 2026 Comettrail (invented). Built with bestax."
      />
      <Section bgColor="scheme-main-bis" pt="0" pb="5">
        <Container>
          <NotReal name="Comettrail" kind="exchange">
            None of its coins exist, and nothing here is advice.
          </NotReal>
        </Container>
      </Section>
    </>
  );
}
