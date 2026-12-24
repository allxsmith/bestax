import { Link, Outlet } from 'react-router';
import { Button, Container, Section } from '@allxsmith/bestax-bulma';
import { SchemeToggle } from './blocks/color-scheme';
import { DemoBand, NotReal } from './blocks/fintech-kit';
import { SiteFooter } from './blocks/site-footer';
import { SiteSearch, type SearchEntry } from './blocks/site-search';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';
import { COINS } from './data/coins';
import { ARTICLES, helpPath } from './data/help';
import { LEGAL } from './data/legal';

const NAV = [
  { label: 'Markets', to: '/#markets', within: '/coins/*' },
  { label: 'Trade', to: '/app/trade/BMTH' },
  { label: 'Fees', to: '/fees' },
  { label: 'Card', to: '/card', within: '/card/*' },
  { label: 'Security', to: '/security' },
  { label: 'Help', to: '/help', within: '/help/*' },
];

// What the public site's search finds, from the help center or with its keys.
const ENTRIES: SearchEntry[] = [
  ...ARTICLES.map(({ article, topic }) => ({
    to: helpPath(article),
    title: article.title,
    group: 'Help',
    text: article.lead,
    body: [...article.steps, article.note].join(' '),
    icon: topic.icon,
    hint: topic.title,
  })),
  { to: '/fees', title: 'Fees', group: 'Pages', icon: 'percent' },
  {
    to: '/card',
    title: 'The card',
    group: 'Pages',
    icon: 'credit-card',
    keywords: ['cashback'],
  },
  {
    to: '/card/compare',
    title: 'Compare the cards',
    group: 'Pages',
    icon: 'credit-card',
  },
  {
    to: '/security',
    title: 'Security',
    group: 'Pages',
    icon: 'shield-halved',
    keywords: ['hacked', 'stolen', 'scam'],
  },
  ...LEGAL.map(({ path, title, lead }) => ({
    to: path,
    title,
    group: 'Pages',
    text: lead,
    icon: 'scale-balanced',
  })),
  ...COINS.map(({ symbol, name }) => ({
    to: `/coins/${symbol}`,
    title: name,
    group: 'Coins',
    hint: symbol,
    icon: 'coins',
  })),
];
const SUGGESTED = [
  '/help/is-any-of-this-real',
  '/help/market-and-limit-orders',
  '/help/add-a-passkey',
];

/** The public frame: the demo band, the navbar, the page, and the footer. */
export function SiteLayout() {
  return (
    <SiteSearch
      entries={ENTRIES}
      label="Search Comettrail"
      suggested={SUGGESTED}
      tries={['order', 'card', 'passkey']}
    >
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
              { label: 'Fees', to: '/fees' },
            ],
          },
          {
            title: 'Card',
            items: [
              { label: 'The card', to: '/card' },
              { label: 'Compare the cards', to: '/card/compare' },
              { label: 'Apply', to: '/card/apply' },
            ],
          },
          {
            title: 'Account',
            items: [
              { label: 'Sign in', to: '/sign-in' },
              { label: 'Security', to: '/security' },
              { label: 'Help center', to: '/help' },
            ],
          },
          {
            title: 'Legal',
            items: LEGAL.map(({ path, title }) => ({ label: title, to: path })),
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
    </SiteSearch>
  );
}
