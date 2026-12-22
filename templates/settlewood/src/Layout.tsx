import { useEffect, useMemo, useState } from 'react';
import {
  Link,
  Outlet,
  ScrollRestoration,
  useLocation,
  useMatches,
} from 'react-router';
import {
  Badge,
  Box,
  Button,
  Container,
  Flex,
  Icon,
  IconButton,
  Section,
  Span,
  Theme,
} from '@allxsmith/bestax-bulma';
import { SchemeSwitch, useColorMode } from './blocks/color-scheme';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { useCart } from './blocks/store-kit';
import { Added } from './composites/Added';
import { Brand } from './composites/Brand';
import { ShopContext, type Shop } from './composites/shop';
import { STORE } from './data';
import { DEFAULT } from './sofa';
import { cart } from './store';
import './settlewood.css';

const NAV = [
  { label: 'The sofa', to: '/' },
  { label: 'Fabrics', to: '/swatches' },
  { label: 'Reviews', to: '/reviews' },
  { label: 'Delivery', to: '/delivery' },
];

/** The browser tab takes the page's title. */
function usePageTitle() {
  const matches = useMatches();
  const title = matches
    .map(match => (match.handle as { title?: string } | undefined)?.title)
    .filter(Boolean)
    .pop();
  useEffect(() => {
    document.title =
      title && title !== 'The sofa'
        ? `${title} - ${STORE.name}`
        : `${STORE.name} - one sofa, made to order`;
  }, [title]);
}

/** A link to a section of a page, `/#dimensions`, scrolls to it once it's there. */
function useScrollToSection() {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key]);
}

function Promises() {
  return (
    <Box
      shadow="shadowless"
      radius="radiusless"
      display="flex"
      mb="0"
      bgColor="scheme-main-ter"
      justifyContent="center"
      columnGap="5"
      px="4"
      py="2"
      textSize="7"
    >
      <Span>
        <Icon name="moon" size="small" /> 100-night home trial
      </Span>
      <Span visibilityMobile="hidden">
        <Icon name="truck" size="small" /> Free white-glove delivery
      </Span>
      <Span>
        <Icon name="flask" size="small" /> Demo store: no real orders
      </Span>
    </Box>
  );
}

function CartButton() {
  const { count } = useCart(cart);
  return (
    <Badge content={count} color="primary" overlap="circle">
      <IconButton
        as={Link}
        to="/cart"
        icon={<Icon name="cart-shopping" />}
        aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}
      />
    </Badge>
  );
}

/** Every page: the promises, the navbar, the page, the footer and the cart's drawer. */
export function Layout() {
  const { mode } = useColorMode();
  const { pathname } = useLocation();
  const [config, setConfig] = useState(DEFAULT);
  const [open, setOpen] = useState(false);
  usePageTitle();
  useScrollToSection();
  const shop = useMemo<Shop>(
    () => ({ config, setConfig, openCart: () => setOpen(true) }),
    [config]
  );
  const paying = pathname === '/checkout';
  return (
    <Theme isRoot colorMode={mode}>
      <ShopContext value={shop}>
        {paying ? (
          <Section py="4">
            <Container>
              <Flex justifyContent="space-between" alignItems="center">
                <Link to="/" aria-label={`${STORE.name}, home`}>
                  <Brand />
                </Link>
                <Span textSize="7" textColor="grey">
                  <Icon name="flask" size="small" /> Demo checkout
                </Span>
              </Flex>
            </Container>
          </Section>
        ) : (
          <>
            <Promises />
            <SiteNavbar
              contained
              brand={<Brand />}
              links={NAV}
              actions={
                <>
                  <Button as={Link} to="/swatches" color="primary" isLight>
                    <Icon name="swatchbook" />
                    <span>Free swatches</span>
                  </Button>
                  <Span visibilityTouch="hidden">
                    <CartButton />
                  </Span>
                </>
              }
              touchActions={<CartButton />}
            />
          </>
        )}
        <main id="main">
          <Outlet />
        </main>
        {paying ? (
          <Section py="5">
            <Container>
              <Flex
                justifyContent="space-between"
                alignItems="center"
                flexWrap="wrap"
                gap="3"
              >
                <Span textSize="7" textColor="grey">
                  © 2026 {STORE.name}, an invented maker.
                </Span>
                <SchemeSwitch />
              </Flex>
            </Container>
          </Section>
        ) : (
          <SiteFooter
            brand={<Brand />}
            about="One sofa, made well, in four sizes and eight fabrics. Settlewood is an invented maker: nothing here is for sale."
            columns={[
              {
                title: 'The sofa',
                items: [
                  { label: 'Sizes and prices', to: '/' },
                  { label: 'Dimensions', to: '/#dimensions' },
                  { label: 'Fabrics and care', to: '/#materials' },
                  { label: 'Reviews', to: '/reviews' },
                ],
              },
              {
                title: 'Help',
                items: [
                  { label: 'Delivery, trial and returns', to: '/delivery' },
                  { label: 'Free swatches', to: '/swatches' },
                  {
                    label: STORE.email,
                    icon: 'envelope',
                    href: `mailto:${STORE.email}`,
                  },
                  { label: STORE.hours, icon: 'clock' },
                ],
              },
            ]}
            copyright={`© 2026 ${STORE.name}. An invented furniture maker, made for a bestax template.`}
          />
        )}
        <Added open={open} onClose={() => setOpen(false)} />
        <ScrollRestoration />
      </ShopContext>
    </Theme>
  );
}
