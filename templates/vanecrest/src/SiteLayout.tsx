import { useEffect, useLayoutEffect, useRef } from 'react';
import { Outlet, useLocation, useRevalidator } from 'react-router';
import {
  Block,
  Container,
  LinkButton,
  Section,
  Span,
} from '@allxsmith/bestax-bulma';
import { marketApi } from './api.ts';
import { useAccount } from './account.ts';
import { DemoBand, NotReal } from './blocks/fintech-kit';
import { LiveToggle, useLive } from './blocks/live-data';
import { SiteFooter } from './blocks/site-footer';
import { Brand } from './composites/Brand.tsx';
import { SiteNav } from './composites/SiteNav.tsx';
import { useReset } from './composites/useReset.tsx';
import { crossing } from './data/orders.ts';

/**
 * Fills an open order once the clock brings its price. A real backend does
 * this on its own; here the clock runs in the page.
 */
function useOpenOrders() {
  const account = useAccount();
  const { tick } = useLive();
  const { revalidate } = useRevalidator();
  // One request an order, until the page has read the account again.
  const askedRef = useRef(new Set<string>());
  useLayoutEffect(() => {
    for (const order of account?.orders ?? []) {
      if (askedRef.current.has(order.id) || !crossing(order, tick)) continue;
      askedRef.current.add(order.id);
      marketApi
        .fill(order.id, tick)
        // Another tab may have filled or cancelled it first.
        .catch(() => undefined)
        .then(() => revalidate())
        .finally(() => askedRef.current.delete(order.id));
    }
  }, [account, tick, revalidate]);
}

/**
 * Reads the account again when the tab is shown, since another may have
 * changed it. Loading the page's data again drops a form's answer, such as the
 * security page's recovery codes, so it waits for the account's own pages to
 * be left, and happens only for an account that did change.
 */
function useFreshAccount() {
  const account = useAccount();
  const { pathname } = useLocation();
  const { revalidate } = useRevalidator();
  const waits = pathname.startsWith('/account/');
  const seenRef = useRef(account);
  useEffect(() => {
    seenRef.current = account;
  }, [account]);
  useEffect(() => {
    if (waits) return;
    const check = async () => {
      if (document.visibilityState !== 'visible') return;
      // Offline, say: the page keeps what it has.
      const now = await marketApi.account().catch(() => undefined);
      if (
        now &&
        JSON.stringify(now.account) !== JSON.stringify(seenRef.current)
      )
        await revalidate();
    };
    void check();
    const shown = () => void check();
    document.addEventListener('visibilitychange', shown);
    return () => document.removeEventListener('visibilitychange', shown);
  }, [waits, revalidate]);
}

/** Every page: the demo band, which stays in view, the navbar, and the footer. */
export function SiteLayout() {
  useOpenOrders();
  useFreshAccount();
  const account = useAccount();
  const { busy, reset, notice } = useReset();
  return (
    <>
      <Block mb="0" className="demo-band">
        <DemoBand>
          <Span displayTouch="none">
            Every market, price and trader here is invented, and your balance is
            play money.
          </Span>{' '}
          {account && (
            <LinkButton
              type="button"
              variant="underline"
              textColor="warning"
              colorShade="bold"
              textSize="7"
              // `disabled` would take the focus off it.
              aria-disabled={busy || undefined}
              onClick={() => {
                if (!busy) void reset();
              }}
            >
              Reset the demo
            </LinkButton>
          )}{' '}
          <Span ml="2">
            <LiveToggle />
          </Span>
        </DemoBand>
      </Block>
      {notice}
      <SiteNav />
      <main id="main" style={{ background: 'var(--bulma-scheme-main-bis)' }}>
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about="A prediction market demo. Every question, price and person is invented, and nothing here is real money."
        columns={[
          {
            title: 'Markets',
            items: [
              { label: 'Trending', to: '/' },
              { label: 'New', to: '/?sort=new' },
              { label: 'Closing soon', to: '/?sort=closing' },
              { label: 'Resolved', to: '/?status=resolved' },
            ],
          },
          {
            title: 'Learn',
            items: [
              { label: 'How it works', to: '/how-it-works' },
              {
                label: 'How a market resolves',
                to: '/how-it-works#resolve',
              },
              { label: 'Questions', to: '/how-it-works#questions' },
            ],
          },
          {
            title: 'Account',
            items: [
              { label: 'Portfolio', to: '/portfolio' },
              { label: 'Security', to: '/account/security' },
              { label: 'Terms of service', to: '/legal/terms' },
            ],
          },
        ]}
        copyright={`© ${new Date().getFullYear()} Vanecrest (invented). Built with bestax.`}
      />
      <Section bgColor="scheme-main-bis" pt="0" pb="5">
        <Container>
          <NotReal name="Vanecrest" kind="market">
            Nothing can be paid in or out, and none of its places, teams or
            events exist.
          </NotReal>
        </Container>
      </Section>
    </>
  );
}
