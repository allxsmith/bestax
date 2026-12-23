import { Outlet } from 'react-router';
import {
  Button,
  ConfigProvider,
  Icon,
  IconButton,
  Theme,
} from '@allxsmith/bestax-bulma';
import { prismHighlighter } from './blocks/code-highlight';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { SiteFooter } from './blocks/site-footer';
import { ScrollMemory } from './blocks/scroll-memory';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';
import { SubscribeProvider, useSubscribe } from './composites/Subscribe';
import { RELEASES, SITE, pathOf } from './content';

/**
 * For the desktop. In the burger's menu it would hide itself as it opened the
 * form, with nowhere to give the keyboard back to, and `UpdatesIcon` is beside
 * the burger there.
 */
function UpdatesButton() {
  const subscribe = useSubscribe();
  return (
    <Button
      color="primary"
      visibilityTouch="hidden"
      onClick={() => subscribe()}
    >
      <Icon name="envelope" />
      <span>Get updates</span>
    </Button>
  );
}

function UpdatesIcon() {
  const subscribe = useSubscribe();
  return (
    <IconButton
      icon={<Icon name="envelope" />}
      aria-label="Get updates by email"
      onClick={() => subscribe()}
    />
  );
}

/** Every page: the navbar, the page, the footer, and the form for updates. */
export function Layout() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <ConfigProvider codeHighlighter={prismHighlighter}>
        <SubscribeProvider>
          <SiteNavbar
            contained
            brand={<Brand />}
            links={[
              { label: 'Changelog', to: '/', within: '/releases/*' },
              { label: 'Roadmap', to: '/roadmap' },
            ]}
            actions={
              <>
                <SchemeToggle />
                <UpdatesButton />
              </>
            }
            touchActions={<UpdatesIcon />}
          />
          <main>
            <Outlet />
          </main>
          <SiteFooter
            brand={<Brand />}
            about={SITE.about}
            columns={[
              {
                title: 'Updates',
                items: [
                  { label: 'Changelog', to: '/' },
                  { label: 'Roadmap', to: '/roadmap' },
                  {
                    label: 'Feed',
                    href: `${import.meta.env.BASE_URL}feed.xml`,
                  },
                ],
              },
              {
                title: 'Lately',
                items: RELEASES.slice(0, 4).map(({ version, title }) => ({
                  label: title,
                  to: pathOf(version),
                })),
              },
            ]}
            copyright="© 2026 Pebblepath, an invented product. Made by a small team in Brackenford."
          />
          <ScrollMemory />
        </SubscribeProvider>
      </ConfigProvider>
    </Theme>
  );
}
