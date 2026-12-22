import { useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigationType } from 'react-router';
import { Button, Icon, Span } from '@allxsmith/bestax-bulma';
import { useSession } from './blocks/auth-kit';
import { SchemeToggle } from './blocks/color-scheme';
import { SiteNavbar } from './blocks/site-navbar';
import { SiteFooter } from './blocks/site-footer';
import { Brand } from './composites/Brand.tsx';
import { FOOTER, NAV, SIGN_IN, SIGN_UP, TAGLINE } from './site/content.ts';

// The page last on show, from the one the browser loaded on, or null once
// the app or a sign-in page has taken this layout away.
let last: string | null = window.location.pathname;

/**
 * A link to a section of a page, `/features#models`, scrolls to it once the
 * page is there, each time it's followed, the same address again included.
 * Back and Forward to another page return to where the visitor was, which
 * App.tsx's ScrollRestoration does.
 */
function useScrollToSection() {
  const { hash, key, pathname } = useLocation();
  const type = useNavigationType();
  useEffect(() => {
    // A plain link to a section, `#document`, is a POP too, on its own page.
    const returning = type === 'POP' && last !== window.location.pathname;
    last = window.location.pathname;
    if (!hash || returning) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key, pathname, type]);
  useEffect(
    () => () => {
      last = null;
    },
    []
  );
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
    </>
  );
}
