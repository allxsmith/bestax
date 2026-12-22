import { useEffect, type MouseEvent, type ReactNode } from 'react';
import {
  Link as RouterLink,
  Outlet,
  useLocation,
  useNavigate,
  useNavigation,
} from 'react-router';
import {
  Block,
  Container,
  Flex,
  Footer as PageFooter,
  Icon,
  Link,
  Paragraph,
  Progress,
  Section,
  Span,
} from '@allxsmith/bestax-bulma';
import { SchemeSwitch } from './blocks/color-scheme';
import { Announcement } from './composites/Announcement';
import { Brand } from './composites/Brand';
import { Footer } from './composites/Footer';
import { SiteNav } from './composites/SiteNav';
import { SHOP } from './data/store';
import { ShoppingProvider } from './shopping';

/**
 * Follows a plain click on a link into the shop in the router, so the blocks'
 * own links, such as a product card's, don't load the page again. A router
 * link has already been followed by the time its click gets here.
 */
function RoutedLinks({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const follow = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    const link = (event.target as Element).closest('a');
    const href = link?.getAttribute('href');
    if (
      !href?.startsWith('/') ||
      link?.target ||
      link?.hasAttribute('download')
    )
      return;
    event.preventDefault();
    void navigate(href);
  };
  return (
    <Block mb="0" className="shop-frame" onClick={follow}>
      {children}
    </Block>
  );
}

/** Brings a link's `#section` into view once its page has drawn. */
function useHashTarget() {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key]);
}

/** The shop's pages: the announcement, the navbar, the page and the footer. */
export function Layout() {
  const busy = useNavigation().state !== 'idle';
  useHashTarget();
  return (
    <RoutedLinks>
      <ShoppingProvider>
        <Announcement />
        <SiteNav />
        {busy && <Progress size="small" color="primary" aria-label="Loading" />}
        <main id="main">
          <Outlet />
        </main>
        <Footer />
      </ShoppingProvider>
    </RoutedLinks>
  );
}

/** The room round the auth kit's account pages, which leave it to the app. */
export function AccountFrame() {
  return (
    <Section>
      <Container>
        <Outlet />
      </Container>
    </Section>
  );
}

/** The checkout's own frame: the brand and a way back, and nothing to wander off to. */
export function CheckoutLayout() {
  return (
    <Block mb="0" className="shop-frame">
      <header>
        <Container>
          <Flex
            justifyContent="space-between"
            alignItems="center"
            gap="3"
            px="4"
            py="4"
          >
            <Link as={RouterLink} to="/bag">
              <Icon name="arrow-left" size="small" /> <span>Back to bag</span>
            </Link>
            <Link as={RouterLink} to="/" aria-label={`${SHOP.name}, home`}>
              <Brand />
            </Link>
            <Span textColor="grey">
              <Icon name="lock" size="small" />{' '}
              <Span displayMobile="none">Checkout</Span>
            </Span>
          </Flex>
        </Container>
      </header>
      <main id="main" className="checkout-main">
        <Outlet />
      </main>
      <PageFooter py="5" bgColor="scheme-main">
        <Container>
          <Flex
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap="3"
          >
            <Paragraph textSize="7" textColor="grey">
              © 2026 {SHOP.name}, an invented label.
            </Paragraph>
            <SchemeSwitch />
          </Flex>
        </Container>
      </PageFooter>
    </Block>
  );
}
