import { useEffect } from 'react';
import { Outlet, useMatches } from 'react-router';
import { Block, Container, Paragraph, SkipLink } from '@allxsmith/bestax-bulma';
import { ScrollMemory } from './blocks/scroll-memory';
import { Surface } from './composites/Surface.tsx';
import { PurseProvider } from './purse.tsx';
import { DEMO_LINE, NAME } from './site.ts';
import { wallet } from './wallet/index.ts';

/** The browser's tab takes the page's name. */
function usePageTitle() {
  const title = useMatches()
    .map(({ handle }) => (handle as { title?: string } | undefined)?.title)
    .findLast(Boolean);
  useEffect(() => {
    document.title = title ? `${title} - ${NAME}` : NAME;
  }, [title]);
}

/** What every page has, the shut purse's too. */
export function Layout() {
  usePageTitle();
  return (
    <Surface>
      <SkipLink href="#main" />
      <Block role="note" className="demo-line">
        <Container>
          <Paragraph textSize="7">{DEMO_LINE}</Paragraph>
        </Container>
      </Block>
      <PurseProvider wallet={wallet}>
        <Outlet />
      </PurseProvider>
      <ScrollMemory />
    </Surface>
  );
}
