import { useEffect } from 'react';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { Block, Button, Container, Section } from '@allxsmith/bestax-bulma';
import { SchemeToggle } from './blocks/color-scheme';
import { DemoBand, NotReal } from './blocks/fintech-kit';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';

const NAV = [
  { label: 'Cards', to: '/#cards' },
  { label: 'The Everyday card', to: '/card' },
  { label: 'Card controls', to: '/#controls' },
  { label: 'Apply', to: '/apply' },
];

/** A link to a section of a page, `/#cards`, scrolls to it once the page is there. */
function useScrollToSection() {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key]);
}

/** Every public page: the demo band, the navbar, the page, and the footer. */
export function SiteLayout() {
  useScrollToSection();
  return (
    <>
      <DemoBand>
        Thistlebrook is invented for a bestax template: no real accounts, offers
        or cards, and nothing you type leaves your browser.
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
            <Button as={Link} to="/apply" color="primary">
              Apply for a card
            </Button>
          </>
        }
      />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about="Everyday banking, in plain view. An invented bank in a bestax template."
        columns={[
          {
            title: 'Cards',
            items: [
              { label: 'Everyday card', to: '/card' },
              { label: 'Compare cards', to: '/card#compare' },
              { label: 'Card controls', to: '/#controls' },
            ],
          },
          {
            title: 'Get started',
            items: [
              { label: 'Apply for a card', to: '/apply' },
              { label: 'Sign in', to: '/sign-in' },
              { label: 'Open an account', to: '/sign-up' },
            ],
          },
          {
            title: 'Help',
            items: [
              { label: 'Questions about the card', to: '/card#questions' },
              { label: 'Terms of service', to: '/legal/terms' },
            ],
          },
        ]}
        copyright="© 2026 Thistlebrook (invented). Built with bestax."
      />
      <Section pt="0">
        <Container>
          <Block>
            <NotReal name="Thistlebrook" kind="bank">
              Card forms take only the demo&apos;s test numbers.
            </NotReal>
          </Block>
        </Container>
      </Section>
      <ScrollRestoration />
    </>
  );
}
