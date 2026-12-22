/**
 * A scene on its own, for the project a scene with no preview of its own
 * runs in: three of its seeds on a light page and on a dark one, for each
 * kind of a scene with kinds. A mascot sits in the button a template puts it
 * in, so a press plays its trick. The reader writes the App.tsx that renders
 * it, naming the scene and its kinds.
 *
 * At `#card` (CARD_PAGE in scripts/lib/templates.mjs) it is the scene alone
 * instead, at its first seed and its default kind with no words, across the
 * window in the color scheme the browser asks for: the picture the gallery's
 * Blocks page shows for it.
 */
import {
  Fragment,
  useEffect,
  useState,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  Column,
  Columns,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';

/** The seeds a preview shows. */
const SEEDS = [1, 2, 3];

/**
 * The text color of the half it is set on. Bulma sets `color` on the body
 * alone, from the page's own scheme, so a half in the other scheme sets its
 * own, or its captions keep the page's. No helper prop sets it.
 */
const SCHEME_TEXT = { color: 'var(--bulma-text)' };

/** The hash of the page that shows the scene alone, for a card. */
const CARD = '#card';

/** A mascot's box on the card: the window, less the section's padding. */
const MASCOT_BOX = { height: 'calc(100vh - 6rem)' };

/** A backdrop's box on the card: the window. */
const BACKDROP_BOX = { height: '100vh' };

/** Whether the page is the card's, kept up to date as the hash changes. */
function useCard() {
  const [card, setCard] = useState(() => window.location.hash === CARD);
  useEffect(() => {
    const changed = () => setCard(window.location.hash === CARD);
    window.addEventListener('hashchange', changed);
    return () => window.removeEventListener('hashchange', changed);
  }, []);
  return card;
}

/** What a mascot's button takes, as the scene kit's SceneButton does. */
interface ButtonProps {
  label: string;
  says: string;
  children: ReactNode;
}

export interface ScenePreviewProps<K extends string> {
  /** The scene's title, from its block.json. */
  title: string;
  /** The scene, drawn once per seed, and once per seed of each kind. */
  scene: ComponentType<{
    seed?: number;
    kind?: K;
    fit?: 'contain' | 'cover';
    style?: CSSProperties;
  }>;
  /** A scene's kinds, from its block.json, the default first. */
  kinds?: K[];
  /** A mascot's words and the button that plays its trick. */
  mascot?: { label: string; says: string; button: ComponentType<ButtonProps> };
}

export function ScenePreview<K extends string>({
  title,
  scene: Scene,
  kinds,
  mascot,
}: ScenePreviewProps<K>) {
  const card = useCard();
  if (card) {
    // A mascot stands whole on the page, inside the section's padding. Any
    // other scene is a backdrop, which covers the window, cropping the calm
    // edges every scene keeps.
    return mascot ? (
      <Section bgColor="scheme-main">
        <Scene seed={1} style={MASCOT_BOX} />
      </Section>
    ) : (
      <Scene seed={1} fit="cover" style={BACKDROP_BOX} />
    );
  }
  // A scene with kinds shows its seeds for each kind, the default first.
  const rows: (K | undefined)[] = kinds ?? [undefined];
  return (['light', 'dark'] as const).map(theme => (
    <div key={theme} data-theme={theme}>
      <Section bgColor="scheme-main" style={SCHEME_TEXT}>
        <Title size="4">
          {title} on a {theme} page
        </Title>
        {rows.map(kind => (
          <Fragment key={kind ?? ''}>
            {kind === undefined ? null : (
              <Title as="h2" size="5">
                Kind {kind}
              </Title>
            )}
            <Columns>
              {SEEDS.map(seed => (
                <Column key={seed}>
                  {mascot ? (
                    <mascot.button label={mascot.label} says={mascot.says}>
                      <Scene seed={seed} kind={kind} />
                    </mascot.button>
                  ) : (
                    <Scene seed={seed} kind={kind} />
                  )}
                  <Paragraph textAlign="centered">Seed {seed}</Paragraph>
                </Column>
              ))}
            </Columns>
          </Fragment>
        ))}
      </Section>
    </div>
  ));
}
