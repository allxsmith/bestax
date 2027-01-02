import { useEffect, type CSSProperties } from 'react';
import {
  Link as RouterLink,
  Outlet,
  useLocation,
  useMatches,
} from 'react-router';
import {
  Button,
  Column,
  Columns,
  Container,
  Footer,
  Icon,
  Link,
  Paragraph,
  SkipLink,
  Theme,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { SiteNavbar } from './blocks/site-navbar';
import { Mark } from './composites/marks.tsx';
import { PALETTE } from './palette.ts';
import { PicksProvider } from './picks.tsx';
import { DEMO_LINE, LINKS, NAME, PHONE, PHONE_LINK, TOWNS } from './site.ts';

const EMERGENCY = '/water-everywhere';

/** The browser's tab takes the page's name. */
function usePageTitle() {
  const title = useMatches()
    .map(({ handle }) => (handle as { title?: string } | undefined)?.title)
    .findLast(Boolean);
  useEffect(() => {
    document.title = title ? `${title} - ${NAME}` : NAME;
  }, [title]);
}

const EmergencyButton = ({
  className,
  hasArrow,
}: {
  className?: string;
  hasArrow?: boolean;
}) => (
  <Button as={RouterLink} to={EMERGENCY} color="danger" className={className}>
    <Icon name="phone" size="small" />
    <span>Water everywhere?</span>
    {hasArrow && <Icon name="arrow-right" size="small" />}
  </Button>
);

/** Every page, between the bar and the footer. */
export function Layout() {
  const { mode } = useColorMode();
  const { pathname } = useLocation();
  usePageTitle();
  const isEmergency = pathname === EMERGENCY;
  return (
    <Theme isRoot colorMode={mode}>
      <div className="site" style={PALETTE as CSSProperties}>
        <SkipLink href="#main" />
        <div className={pathname === '/' ? 'top is-tiled' : 'top'}>
          <SiteNavbar
            contained
            className="bar"
            brand={
              <span className="brand">
                <Mark />
                {NAME}
              </span>
            }
            links={LINKS}
            touchActions={
              <>
                <EmergencyButton className="is-tablet-only" />
                <SchemeToggle />
              </>
            }
            actions={
              <>
                <EmergencyButton />
                <SchemeToggle />
              </>
            }
          />
          {!isEmergency && (
            <EmergencyButton className="is-phone-bar" hasArrow />
          )}
        </div>
        <PicksProvider>
          <main id="main" tabIndex={-1}>
            <Outlet />
          </main>
        </PicksProvider>
        <Footer>
          <Container>
            <Columns>
              <Column size="two-fifths">
                <Paragraph className="foot-name">{NAME}</Paragraph>
                <Paragraph>
                  Plumbing and heating in Harrowmede and the towns around it.
                </Paragraph>
                <Paragraph className="demo-line">{DEMO_LINE}</Paragraph>
              </Column>
              <Column>
                <Paragraph textWeight="semibold">Call us</Paragraph>
                <Link href={PHONE_LINK} className="foot-phone">
                  {PHONE}
                </Link>
                <Paragraph>8 to 6, and all night for leaks</Paragraph>
              </Column>
              <Column>
                <Paragraph textWeight="semibold">Where we go</Paragraph>
                <Paragraph>
                  {TOWNS.map(({ name }) => name).join(', ')}
                </Paragraph>
              </Column>
            </Columns>
          </Container>
        </Footer>
        <ScrollMemory />
      </div>
    </Theme>
  );
}
