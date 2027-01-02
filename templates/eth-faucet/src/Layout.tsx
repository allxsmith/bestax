import { useEffect, type CSSProperties } from 'react';
import { Link as RouterLink, Outlet, useMatches } from 'react-router';
import {
  Container,
  Footer,
  Link,
  SkipLink,
  Span,
  Theme,
} from '@allxsmith/bestax-bulma';
import {
  SchemeSwitch,
  SchemeToggle,
  useColorMode,
} from './blocks/color-scheme';
import { NoticeBar } from './blocks/notice-bar';
import { ScrollMemory } from './blocks/scroll-memory';
import { SiteNavbar } from './blocks/site-navbar';
import { Mark } from './composites/Mark.tsx';
import { FaucetProvider } from './faucet.tsx';
import { usePalette } from './palette.ts';
import { mix, shade } from './scenes/scene-kit';
import { NAME, NETWORK } from './site.ts';

const LINKS = [
  { label: 'Claim', to: '/' },
  { label: 'Claims', to: '/claims', within: '/claims/*' },
  { label: 'Rules and questions', to: '/rules' },
  { label: 'Privacy', to: '/privacy' },
];

const Brand = () => (
  <span className="brand">
    <Mark />
    {NAME}
  </span>
);

/** The browser's tab takes the page's name. */
function usePageTitle() {
  const title = useMatches()
    .map(({ handle }) => (handle as { title?: string } | undefined)?.title)
    .findLast(Boolean);
  useEffect(() => {
    document.title = title ? `${title} - ${NAME}` : NAME;
  }, [title]);
}

/** Every page, between the bar and the footer, with the art's colors around it. */
export function Layout() {
  const { mode } = useColorMode();
  const palette = usePalette();
  usePageTitle();
  const art = {
    '--copper': palette.warm,
    '--copper-lit': shade(palette.warm, 0.4),
    '--copper-dark': shade(palette.warm, -0.36),
    '--water': palette.body[1],
    '--brass': palette.glow,
    '--steel': palette.dark ? '#5d777d' : '#7d969b',
    '--enamel': palette.pale,
    '--sky': `linear-gradient(${palette.field.join()})`,
    '--hill-1': palette.dark ? '#1c4a4d' : '#9fcbb8',
    '--hill-2': palette.dark ? '#143a3d' : '#6fae99',
    '--hill-3': palette.dark ? '#0d292c' : '#3f8474',
    '--water-faint': mix(
      palette.body[1],
      palette.dark ? palette.ink : palette.pale,
      0.55
    ),
  } as CSSProperties;
  return (
    <Theme isRoot colorMode={mode}>
      <div className="site" style={art}>
        <SkipLink href="#main" />
        <div className="demo-line">
          <NoticeBar icon="flask" tone="info">
            A demo. No coins are sent, and every address here is invented.
          </NoticeBar>
        </div>
        <SiteNavbar
          contained
          className="well-nav"
          brand={<Brand />}
          links={LINKS}
          touchActions={<SchemeToggle />}
          actions={
            <>
              <Span className="network">{NETWORK}</Span>
              <SchemeToggle className="is-wide-only" />
            </>
          }
        />
        <FaucetProvider>
          <main id="main" tabIndex={-1}>
            <Outlet />
          </main>
        </FaucetProvider>
        <Footer>
          <Container className="foot">
            <Brand />
            <span>Test coins have no value and can’t be sold.</span>
            <nav aria-label="Footer">
              {LINKS.slice(1).map(({ label, to }) => (
                <Link key={to} as={RouterLink} to={to}>
                  {label}
                </Link>
              ))}
            </nav>
            <SchemeSwitch />
          </Container>
        </Footer>
        <ScrollMemory />
      </div>
    </Theme>
  );
}
