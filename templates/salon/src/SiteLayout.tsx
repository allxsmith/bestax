import { useEffect } from 'react';
import { Form, Link as RouterLink, Outlet, useMatches } from 'react-router';
import { Button, Icon, IconButton } from '@allxsmith/bestax-bulma';
import { useSession } from './blocks/auth-kit';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';
import { Band } from './composites/Parts';
import { SALON } from './data/salon';
import { isStaff } from './data/staff';

const NAV = [
  { label: 'Services', to: '/#services' },
  { label: 'Team', to: '/team', within: '/team/*' },
  { label: 'Gift cards', to: '/gift-cards' },
  { label: 'Visit us', to: '/#visit-us' },
];

/** The browser tab takes the page's title. */
function usePageTitle() {
  const title = useMatches()
    .map(match => (match.handle as { title?: string } | undefined)?.title)
    .filter(Boolean)
    .pop();
  useEffect(() => {
    document.title =
      title && title !== 'Home'
        ? `${title} - ${SALON.name}`
        : `${SALON.name} - salon and day spa in ${SALON.town}`;
  }, [title]);
}

/** The room round the auth kit's account pages, which leave it to the app. */
export function AccountFrame() {
  return (
    <Band muted>
      <Outlet />
    </Band>
  );
}

/** Every public page: the navbar, the page, the footer. */
export function SiteLayout() {
  const session = useSession();
  usePageTitle();
  const staff = isStaff(session);
  const links = session
    ? [...NAV, { label: 'My visits', to: '/my-visits' }]
    : NAV;
  return (
    <>
      <SiteNavbar
        brand={<Brand size={36} />}
        links={staff ? [...links, { label: 'Front desk', to: '/desk' }] : links}
        contained
        actions={
          <>
            <Button as={RouterLink} to="/book" color="primary">
              <Icon name="calendar-check" />
              <span>Book a visit</span>
            </Button>
            {session ? (
              <Form method="post" action="/sign-out">
                <IconButton
                  type="submit"
                  icon="right-from-bracket"
                  aria-label="Sign out"
                />
              </Form>
            ) : (
              <Button as={RouterLink} to="/sign-in">
                Sign in
              </Button>
            )}
          </>
        }
      />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about="Cuts, color, massage and facials under one roof, over the bookshop."
        columns={[
          {
            title: 'The salon',
            items: [
              { label: 'Services and prices', to: '/#services' },
              { label: 'The team', to: '/team' },
              { label: 'Gift cards', to: '/gift-cards' },
            ],
          },
          {
            title: 'Your visit',
            items: [
              { label: 'Book a visit', to: '/book' },
              { label: 'My visits', to: '/my-visits' },
              { label: 'Front desk sign in', to: '/desk', icon: 'lock' },
            ],
          },
          {
            title: 'Find us',
            items: [
              { label: `${SALON.street}, ${SALON.town}`, icon: 'location-dot' },
              { label: SALON.phone, href: `tel:${SALON.tel}`, icon: 'phone' },
              {
                label: SALON.email,
                href: `mailto:${SALON.email}`,
                icon: 'envelope',
              },
            ],
          },
        ]}
        copyright={`© ${new Date().getFullYear()} ${SALON.name}. An invented salon in a made-up town, for a bestax template.`}
      />
    </>
  );
}
