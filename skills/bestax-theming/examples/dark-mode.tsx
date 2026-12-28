// Light and dark modes for an app built on @allxsmith/bestax-bulma, with the
// visitor's choice kept between visits.
//
// ColorModeToggle and ColorModeSwitch save the choice in localStorage and write
// Bulma's `data-theme` on <html> (and `data-<prefix>theme` under a
// ConfigProvider `classPrefix`), so the app holds no state for it and passes no
// `colorMode` to Theme. Every control on the page, every open tab and the OS
// setting stay in step.
//
// The page can paint before the app's script runs, in the OS scheme, so a saved
// choice needs a script in the <head> as well. getColorModeScript returns it.
// In a Vite app, a plugin in vite.config.ts puts it in index.html:
//
//   import { getColorModeScript } from '@allxsmith/bestax-bulma';
//
//   plugins: [
//     react(),
//     {
//       name: 'color-mode-script',
//       transformIndexHtml: () => [
//         {
//           tag: 'script',
//           children: getColorModeScript(),
//           injectTo: 'head-prepend',
//         },
//       ],
//     },
//   ],
//
// In a Next.js root layout, render it as
// `<script dangerouslySetInnerHTML={{ __html: getColorModeScript() }} />` in
// <head>, and set `suppressHydrationWarning` on <html>. Keep it a plain script,
// never `type="module"`.
//
// A `storageKey` other than the default `theme` goes to every control, every
// useColorMode call (Logo's below) and getColorModeScript, and a `classPrefix`
// goes to getColorModeScript too.
import type { ReactNode } from 'react';
import {
  ColorModeSwitch,
  ColorModeToggle,
  Container,
  Footer,
  Navbar,
  Section,
  useColorMode,
} from '@allxsmith/bestax-bulma';

/** One button in the navbar, and light, dark and system in the footer. */
export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <Navbar aria-label="Site">
        <Navbar.Brand>
          <Navbar.Item href="/">Tallypost</Navbar.Item>
          <Navbar.Item as="div">
            <ColorModeToggle />
          </Navbar.Item>
        </Navbar.Brand>
      </Navbar>
      <Section>
        <Container>{children}</Container>
      </Section>
      <Footer>
        <ColorModeSwitch size="small" isCentered />
      </Footer>
    </>
  );
}

/** Something that differs by scheme reads the one on screen from the hook. */
export function Logo() {
  const { scheme } = useColorMode();
  return (
    <img
      src={scheme === 'dark' ? '/logo-dark.svg' : '/logo-light.svg'}
      alt="Tallypost"
    />
  );
}
