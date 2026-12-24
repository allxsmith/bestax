import { Link as RouterLink, Outlet, useLocation } from 'react-router';
import {
  Block,
  Button,
  CopyButton,
  Flex,
  Icon,
  Paragraph,
  Theme,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { Backdrop } from './composites/Backdrop';
import { LookPicker } from './composites/LookPicker';
import { BAND } from './content';
import { useLook } from './themes';

/** Every page: the look's sky, one narrow column, and the looks at its foot. */
export function Layout() {
  const { mode, scheme } = useColorMode();
  const { theme, asText } = useLook();
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  return (
    <Theme
      isRoot
      colorMode={mode}
      {...theme}
      bulmaVars={asText && { '--bulma-primary-on-scheme-l': asText[scheme] }}
    >
      <Backdrop />
      {/* Not a Section: a header or footer inside one is not the page's own. */}
      <Block px="5" py="5" mb="0">
        <Block mx="auto" className={isHome ? 'column-narrow' : 'column-wide'}>
          <Flex as="header" alignItems="center" gap="2" mb="5">
            {!isHome && (
              <Button as={RouterLink} to="/" isRounded>
                <Icon name="arrow-left" />
                <span>{BAND.name}</span>
              </Button>
            )}
            <CopyButton
              value={window.location.href}
              labels={{ copy: 'Copy this link' }}
              showLabel={isHome}
              isRounded
              ml="auto"
            />
            <SchemeToggle />
          </Flex>
          <main>
            <Outlet />
          </main>
          <Flex
            as="footer"
            flexDirection="column"
            alignItems="center"
            textAlign="centered"
            gap="4"
            mt="6"
          >
            <div>
              <LookPicker />
            </div>
            <Paragraph textSize="7">
              © 2026 {BAND.name}, an invented band. Every song, venue and town
              here is made up.
            </Paragraph>
          </Flex>
        </Block>
      </Block>
      <ScrollMemory />
    </Theme>
  );
}
