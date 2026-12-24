import { Link, Outlet } from 'react-router';
import { Block, Button, Container, Section } from '@allxsmith/bestax-bulma';
import { SchemeToggle } from './blocks/color-scheme';
import { DemoBand, NotReal } from './blocks/fintech-kit';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';
import { DOCUMENTS } from './data/legal';

const NAV = [
  { label: 'Checking', to: '/checking' },
  { label: 'Savings', to: '/savings' },
  { label: 'Cards', to: '/card', within: '/apply' },
  { label: 'Rates', to: '/rates' },
  { label: 'Branches', to: '/branches' },
  { label: 'Help', to: '/help' },
];

/** Every public page: the demo band, the navbar, the page, and the footer. */
export function SiteLayout() {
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
            title: 'Bank',
            items: [
              { label: 'Checking', to: '/checking' },
              { label: 'Savings', to: '/savings' },
              { label: 'Rates and fees', to: '/rates' },
              { label: 'Branches and ATMs', to: '/branches' },
            ],
          },
          {
            title: 'Cards',
            items: [
              { label: 'Everyday card', to: '/card' },
              { label: 'Compare cards', to: '/card#compare' },
              { label: 'Card controls', to: '/#controls' },
              { label: 'Apply for a card', to: '/apply' },
            ],
          },
          {
            title: 'Help',
            items: [
              { label: 'Help center', to: '/help' },
              { label: 'Security', to: '/security' },
              { label: 'Open an account', to: '/sign-up' },
              { label: 'Sign in', to: '/sign-in' },
            ],
          },
          {
            title: 'Legal',
            items: [
              ...DOCUMENTS.map(({ slug, title }) => ({
                label: title,
                to: `/legal/${slug}`,
              })),
              { label: 'Terms of service', to: '/legal/terms' },
            ],
          },
        ]}
        copyright="© 2026 Thistlebrook (invented). Built with bestax."
      />
      <Section bgColor="scheme-main-bis" pt="0" pb="5">
        <Container>
          <Block>
            <NotReal name="Thistlebrook" kind="bank">
              Card forms take only the demo&apos;s test numbers.
            </NotReal>
          </Block>
        </Container>
      </Section>
    </>
  );
}
