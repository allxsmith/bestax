import { useEffect } from 'react';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { Button, Icon, Span } from '@allxsmith/bestax-bulma';
import { useSession } from './blocks/auth-kit';
import { SchemeToggle } from './blocks/color-scheme';
import { SiteNavbar } from './blocks/site-navbar';
import { SiteFooter } from './blocks/site-footer';
import { Brand } from './composites/Brand.tsx';
import { FOOTER, NAV, SIGN_IN, SIGN_UP, TAGLINE } from './site/content.ts';

/**
 * A link to a section of a page, `/features#models`, scrolls to it once the
 * page is there, each time it's followed, the same address again included.
 */
function useScrollToSection() {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key]);
}

/** Every public page: the navbar, the page, then the footer. */
export function SiteLayout() {
  useScrollToSection();
  const session = useSession();
  return (
    <>
      <SiteNavbar
        brand={<Brand />}
        links={NAV}
        contained
        touchActions={<SchemeToggle />}
        actions={
          <>
            {/* Beside the burger on a phone and tablet, so only here from the desktop up. */}
            <Span visibilityTouch="hidden">
              <SchemeToggle />
            </Span>
            {session ? (
              <Button as={Link} to="/app" color="primary">
                Open Skimstone
              </Button>
            ) : (
              <>
                <Button as={Link} to={SIGN_IN}>
                  <Icon name="right-to-bracket" />
                  <span>Sign in</span>
                </Button>
                <Button as={Link} to={SIGN_UP} color="primary">
                  Try Skimstone
                </Button>
              </>
            )}
          </>
        }
      />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about={TAGLINE}
        columns={FOOTER}
        copyright="© 2026 Skimstone Labs. An invented company, made for a bestax template."
      />
      <ScrollRestoration />
    </>
  );
}
