import { Column, Columns, Link, Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import Intro from './Intro.tsx';
import { DraftingCompass } from './scenes/drafting-compass';

function App() {
  // The visitor's choice, or the system's scheme until they make one. Theme
  // keeps `data-theme` on <html> in step with it.
  const { mode } = useColorMode();

  return (
    <Theme isRoot colorMode={mode}>
      <Link href="#main-content" className="skip-link">
        Skip to content
      </Link>
      <main id="main-content">
        <Columns mt="0">
          <Column size="6" className="cv-about">
            <Intro />
          </Column>
          {/* The art half: the drafting-compass scene, filling the column
              as the original's portrait did. It is decoration, so screen
              readers pass over it. */}
          <Column size="6" className="cv-art" p="0" aria-hidden>
            <DraftingCompass fit="cover" />
          </Column>
        </Columns>
      </main>
    </Theme>
  );
}

export default App;
