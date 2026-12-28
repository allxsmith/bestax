import { Link, Outlet } from 'react-router';
import { Button, Container, Section } from '@allxsmith/bestax-bulma';
import { SchemeToggle } from './blocks/color-scheme';
import { DemoBand, NotReal } from './blocks/fintech-kit';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';

const NAV = [
  { label: 'Stocks', to: '/stocks' },
  { label: 'Funds', to: '/funds' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'Card', to: '/card' },
  { label: 'Research', to: '/research', within: '/research/*' },
  { label: 'Help', to: '/help', within: '/help/*' },
];

/** The public frame: the demo band, the navbar, the page, and the footer. */
export function SiteLayout() {
  return (
    <>
      <DemoBand>
        Oakfurrow is invented for a bestax template: no real accounts, shares or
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
            <Button as={Link} to="/apply" color="primary">
              Open an account
            </Button>
          </>
        }
      />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about="Every purchase plants a share. An invented brokerage in a bestax template."
        columns={[
          {
            title: 'Invest',
            items: [
              { label: 'Stocks', to: '/stocks' },
              { label: 'Funds', to: '/funds' },
              { label: 'Pricing', to: '/pricing' },
              { label: 'Research', to: '/research' },
            ],
          },
          {
            title: 'Card',
            items: [
              { label: 'The card', to: '/card' },
              { label: 'Rewards', to: '/app/card' },
            ],
          },
          {
            title: 'Account',
            items: [
              { label: 'Sign in', to: '/sign-in' },
              { label: 'Portfolio', to: '/app' },
              { label: 'Help', to: '/help' },
              { label: 'Agreements', to: '/agreements' },
              { label: 'Terms of service', to: '/legal/terms' },
            ],
          },
        ]}
        copyright="© 2026 Oakfurrow (invented). Built with bestax."
      />
      <Section bgColor="scheme-main-bis" pt="0" pb="5">
        <Container>
          <NotReal name="Oakfurrow" kind="brokerage">
            None of its companies or funds exist, and nothing here is investment
            advice.
          </NotReal>
        </Container>
      </Section>
    </>
  );
}
